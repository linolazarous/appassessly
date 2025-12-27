// src/api/contactApi.js
import { api, retryWithBackoff, validateResponse, API_ENDPOINTS, apiEvents } from './index';
import { TokenManager } from './index';

/**
 * Contact API Service for Assessly Platform
 * Handles contact form submissions, message management, and analytics
 * Multi-tenant aware with proper admin/role-based permissions
 * Production-ready with error handling, validation, and event tracking
 */

// ===================== HELPER FUNCTIONS =====================

/**
 * Determine content type based on export format
 * @param {string} format - Export format
 * @returns {string} Content type
 */
function getContentType(format) {
  const types = {
    csv: 'text/csv',
    json: 'application/json',
    excel: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    pdf: 'application/pdf'
  };
  
  return types[format] || 'application/octet-stream';
}

/**
 * Generate filename for export
 * @param {string} format - Export format
 * @returns {string} Filename
 */
function generateExportFilename(format) {
  const timestamp = new Date().toISOString().split('T')[0];
  const extensions = {
    csv: 'csv',
    json: 'json',
    excel: 'xlsx',
    pdf: 'pdf'
  };
  
  return `assessly_contacts_${timestamp}.${extensions[format] || 'csv'}`;
}

/**
 * Simple spam detection
 * @param {string} content - Message content
 * @returns {boolean} True if potential spam
 */
function isPotentialSpam(content) {
  if (!content) return false;
  
  const spamIndicators = [
    /http[s]?:\/\/(?!assessly)/gi,
    /(buy|cheap|discount|price|offer|click here)/gi,
    /(viagra|cialis|pharmacy)/gi,
    /(bitcoin|crypto|investment)/gi,
    /(win|prize|lottery|free money)/gi,
    /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b.*\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi
  ];
  
  return spamIndicators.some(pattern => pattern.test(content));
}

/**
 * Enhanced contact form validation
 * @param {Object} formData - Contact form data
 * @returns {Object} Validation result
 */
function validateContactForm(formData) {
  const errors = [];
  const warnings = [];
  
  // Required field validation
  if (!formData.name || formData.name.trim().length < 2) {
    errors.push('Name must be at least 2 characters long');
  } else if (formData.name.trim().length > 100) {
    errors.push('Name must be less than 100 characters');
  }
  
  if (!formData.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
    errors.push('Valid email address is required');
  }
  
  if (!formData.subject || formData.subject.trim().length < 5) {
    errors.push('Subject must be at least 5 characters long');
  } else if (formData.subject.trim().length > 200) {
    errors.push('Subject must be less than 200 characters');
  }
  
  if (!formData.message || formData.message.trim().length < 10) {
    errors.push('Message must be at least 10 characters long');
  } else if (formData.message.trim().length > 5000) {
    errors.push('Message must be less than 5000 characters');
  }
  
  // Optional field validation
  if (formData.phone && !/^[\+]?[(]?[0-9]{1,4}[)]?[-\s\.]?[0-9]{1,4}[-\s\.]?[0-9]{1,9}$/.test(formData.phone)) {
    warnings.push('Phone number format may be invalid');
  }
  
  // Check for spam-like content
  if (formData.message && isPotentialSpam(formData.message)) {
    warnings.push('Message contains content that may be flagged as spam');
  }
  
  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    hasWarnings: warnings.length > 0
  };
}

// ===================== CONSTANTS =====================

const CONTACT_STATUS_OPTIONS = [
  { 
    value: 'new', 
    label: 'New', 
    color: 'blue', 
    icon: 'bell',
    description: 'Recently submitted and not yet reviewed'
  },
  { 
    value: 'pending', 
    label: 'Pending', 
    color: 'orange', 
    icon: 'clock',
    description: 'Under review or awaiting action'
  },
  { 
    value: 'in_progress', 
    label: 'In Progress', 
    color: 'purple', 
    icon: 'progress',
    description: 'Currently being addressed'
  },
  { 
    value: 'awaiting_response', 
    label: 'Awaiting Response', 
    color: 'yellow', 
    icon: 'message',
    description: 'Response sent, waiting for user reply'
  },
  { 
    value: 'resolved', 
    label: 'Resolved', 
    color: 'green', 
    icon: 'check-circle',
    description: 'Successfully resolved and closed'
  },
  { 
    value: 'closed', 
    label: 'Closed', 
    color: 'gray', 
    icon: 'archive',
    description: 'Closed without resolution'
  },
  { 
    value: 'spam', 
    label: 'Spam', 
    color: 'red', 
    icon: 'shield-alert',
    description: 'Marked as spam or irrelevant'
  }
];

const CONTACT_CATEGORY_OPTIONS = [
  { value: 'general', label: 'General Inquiry', icon: 'help-circle' },
  { value: 'technical', label: 'Technical Support', icon: 'settings' },
  { value: 'billing', label: 'Billing & Payments', icon: 'credit-card' },
  { value: 'feature_request', label: 'Feature Request', icon: 'lightbulb' },
  { value: 'bug_report', label: 'Bug Report', icon: 'bug' },
  { value: 'account', label: 'Account Issues', icon: 'user' },
  { value: 'partnership', label: 'Partnership', icon: 'handshake' },
  { value: 'feedback', label: 'Feedback', icon: 'message-square' },
  { value: 'other', label: 'Other', icon: 'more-horizontal' }
];

const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low', color: 'gray', icon: 'chevron-down' },
  { value: 'normal', label: 'Normal', color: 'blue', icon: 'minus' },
  { value: 'high', label: 'High', color: 'orange', icon: 'chevron-up' },
  { value: 'urgent', label: 'Urgent', color: 'red', icon: 'alert-triangle' },
  { value: 'critical', label: 'Critical', color: 'red', icon: 'alert-octagon' }
];

// ===================== MAIN API SERVICE =====================

const contactApi = {
  // ===================== PUBLIC ENDPOINTS =====================
  
  /**
   * Submit a contact form (Public - no authentication required)
   */
  submitContactForm: async (formData) => {
    try {
      // Enhanced validation
      const validation = validateContactForm(formData);
      if (!validation.isValid) {
        throw new Error(`Validation failed: ${validation.errors.join(', ')}`);
      }
      
      const response = await api.post('/api/v1/contact', {
        ...formData,
        userAgent: navigator?.userAgent || 'unknown',
        ipAddress: 'client',
        timestamp: new Date().toISOString(),
        source: 'web_contact_form'
      }, {
        headers: {
          'X-Public-Endpoint': 'true',
          'X-Request-Source': 'contact_form'
        }
      });
      
      validateResponse(response.data, ['success', 'message', 'data']);
      
      // Emit event for tracking
      apiEvents.emit('contact:form_submitted', {
        id: response.data.data?.ticketId || response.data.data?.id,
        email: formData.email,
        subject: formData.subject
      });
      
      return response.data;
    } catch (error) {
      console.error('[ContactAPI] Submit contact form error:', error);
      apiEvents.emit('contact:submission_error', { formData, error });
      throw error;
    }
  },
  
  // ===================== ADMIN ENDPOINTS =====================
  
  /**
   * Fetch all contact messages with pagination and filtering
   */
  fetchMessages: async (options = {}) => {
    try {
      // Check admin permissions
      if (!TokenManager.hasPermission('contact:read') && !TokenManager.hasPermission('admin')) {
        throw new Error('Unauthorized: Admin access required');
      }
      
      const params = {
        page: options.page || 1,
        limit: options.limit || 20,
        ...options
      };
      
      const response = await api.get('/api/v1/contact', { params });
      validateResponse(response.data, ['messages', 'pagination']);
      
      return response.data;
    } catch (error) {
      console.error('[ContactAPI] Fetch messages error:', error);
      throw error;
    }
  },
  
  /**
   * Get a specific contact message by ID
   */
  getMessageById: async (id) => {
    try {
      if (!TokenManager.hasPermission('contact:read') && !TokenManager.hasPermission('admin')) {
        throw new Error('Unauthorized: Admin access required');
      }
      
      const response = await api.get(`/api/v1/contact/${id}`);
      validateResponse(response.data, ['id', 'email', 'subject', 'message', 'createdAt']);
      
      // Emit view event for analytics
      const userInfo = TokenManager.getUserInfo();
      apiEvents.emit('contact:message_viewed', { 
        id, 
        viewedBy: userInfo?.id 
      });
      
      return response.data;
    } catch (error) {
      console.error('[ContactAPI] Get message by ID error:', error);
      throw error;
    }
  },
  
  /**
   * Update contact message status and details
   */
  updateMessage: async (id, updates) => {
    try {
      if (!TokenManager.hasPermission('contact:update') && !TokenManager.hasPermission('admin')) {
        throw new Error('Unauthorized: Admin access required');
      }
      
      const userInfo = TokenManager.getUserInfo();
      const response = await api.patch(`/api/v1/contact/${id}`, {
        ...updates,
        updatedBy: userInfo?.id,
        updatedAt: new Date().toISOString()
      });
      
      validateResponse(response.data, ['id', 'status', 'updatedAt']);
      
      // Emit update events
      apiEvents.emit('contact:message_updated', { 
        id, 
        updates,
        updatedBy: userInfo?.id 
      });
      
      if (updates.status === 'resolved' || updates.status === 'closed') {
        apiEvents.emit('contact:message_resolved', { id, status: updates.status });
      }
      
      return response.data;
    } catch (error) {
      console.error('[ContactAPI] Update message error:', error);
      throw error;
    }
  },
  
  /**
   * Delete a contact message
   */
  deleteMessage: async (id, options = {}) => {
    try {
      if (!TokenManager.hasPermission('contact:delete') && !TokenManager.hasPermission('admin')) {
        throw new Error('Unauthorized: Admin access required');
      }
      
      const userInfo = TokenManager.getUserInfo();
      const response = await api.delete(`/api/v1/contact/${id}`, {
        data: {
          reason: options.reason || 'Admin request',
          deletedBy: userInfo?.id
        }
      });
      
      apiEvents.emit('contact:message_deleted', { 
        id, 
        deletedBy: userInfo?.id,
        reason: options.reason 
      });
      
      return response.data;
    } catch (error) {
      console.error('[ContactAPI] Delete message error:', error);
      throw error;
    }
  },
  
  /**
   * Bulk update contact messages
   */
  bulkUpdateMessages: async (ids, updates) => {
    try {
      if (!TokenManager.hasPermission('contact:update') && !TokenManager.hasPermission('admin')) {
        throw new Error('Unauthorized: Admin access required');
      }
      
      const userInfo = TokenManager.getUserInfo();
      const response = await api.post('/api/v1/contact/bulk-update', {
        ids,
        updates: {
          ...updates,
          updatedBy: userInfo?.id
        }
      });
      
      apiEvents.emit('contact:bulk_updated', { 
        count: ids.length, 
        updates,
        updatedBy: userInfo?.id 
      });
      
      return response.data;
    } catch (error) {
      console.error('[ContactAPI] Bulk update messages error:', error);
      throw error;
    }
  },
  
  /**
   * Bulk delete contact messages
   */
  bulkDeleteMessages: async (ids, options = {}) => {
    try {
      if (!TokenManager.hasPermission('contact:delete') && !TokenManager.hasPermission('admin')) {
        throw new Error('Unauthorized: Admin access required');
      }
      
      const userInfo = TokenManager.getUserInfo();
      const response = await api.post('/api/v1/contact/bulk-delete', {
        ids,
        reason: options.reason || 'Admin bulk delete',
        deletedBy: userInfo?.id
      });
      
      apiEvents.emit('contact:bulk_deleted', { 
        count: ids.length, 
        deletedBy: userInfo?.id 
      });
      
      return response.data;
    } catch (error) {
      console.error('[ContactAPI] Bulk delete messages error:', error);
      throw error;
    }
  },
  
  // ===================== ANALYTICS & REPORTS =====================
  
  /**
   * Get contact analytics with advanced filtering
   */
  getContactAnalytics: async (options = {}) => {
    try {
      if (!TokenManager.hasPermission('contact:read') && !TokenManager.hasPermission('admin')) {
        throw new Error('Unauthorized: Admin access required');
      }
      
      const response = await api.get('/api/v1/contact/analytics', { params: options });
      validateResponse(response.data, [
        'totalMessages', 
        'statusDistribution', 
        'categoryDistribution',
        'responseTimeMetrics'
      ]);
      
      return response.data;
    } catch (error) {
      console.error('[ContactAPI] Get contact analytics error:', error);
      throw error;
    }
  },
  
  /**
   * Export contact messages in various formats
   */
  exportContactMessages: async (options = {}) => {
    try {
      if (!TokenManager.hasPermission('contact:export') && !TokenManager.hasPermission('admin')) {
        throw new Error('Unauthorized: Export access required');
      }
      
      const response = await api.get('/api/v1/contact/export', {
        params: {
          format: options.format || 'csv',
          ...options
        },
        responseType: 'blob'
      });
      
      // Determine content type
      const contentType = getContentType(options.format || 'csv');
      
      return {
        data: response.data,
        contentType,
        filename: generateExportFilename(options.format || 'csv')
      };
    } catch (error) {
      console.error('[ContactAPI] Export contact messages error:', error);
      throw error;
    }
  },
  
  /**
   * Get contact response time metrics
   */
  getResponseTimeMetrics: async (options = {}) => {
    try {
      if (!TokenManager.hasPermission('contact:read') && !TokenManager.hasPermission('admin')) {
        throw new Error('Unauthorized: Admin access required');
      }
      
      const response = await api.get('/api/v1/contact/metrics/response-time', { 
        params: options 
      });
      
      return response.data;
    } catch (error) {
      console.error('[ContactAPI] Get response time metrics error:', error);
      throw error;
    }
  },
  
  /**
   * Get contact trends over time
   */
  getContactTrends: async (options = {}) => {
    try {
      if (!TokenManager.hasPermission('contact:read') && !TokenManager.hasPermission('admin')) {
        throw new Error('Unauthorized: Admin access required');
      }
      
      const response = await api.get('/api/v1/contact/trends', { params: options });
      return response.data;
    } catch (error) {
      console.error('[ContactAPI] Get contact trends error:', error);
      throw error;
    }
  },
  
  // ===================== ADMIN CONFIGURATION =====================
  
  /**
   * Get contact form configuration
   */
  getContactConfig: async () => {
    try {
      if (!TokenManager.hasPermission('admin')) {
        throw new Error('Unauthorized: Super admin access required');
      }
      
      const response = await api.get('/api/v1/contact/config');
      return response.data;
    } catch (error) {
      console.error('[ContactAPI] Get contact config error:', error);
      throw error;
    }
  },
  
  /**
   * Update contact form configuration
   */
  updateContactConfig: async (config) => {
    try {
      if (!TokenManager.hasPermission('admin')) {
        throw new Error('Unauthorized: Super admin access required');
      }
      
      const response = await api.put('/api/v1/contact/config', config);
      apiEvents.emit('contact:config_updated', response.data);
      return response.data;
    } catch (error) {
      console.error('[ContactAPI] Update contact config error:', error);
      throw error;
    }
  },
  
  /**
   * Get automated response templates
   */
  getResponseTemplates: async () => {
    try {
      if (!TokenManager.hasPermission('contact:read') && !TokenManager.hasPermission('admin')) {
        throw new Error('Unauthorized: Admin access required');
      }
      
      const response = await api.get('/api/v1/contact/templates');
      return response.data;
    } catch (error) {
      console.error('[ContactAPI] Get response templates error:', error);
      throw error;
    }
  },
  
  /**
   * Create or update response template
   */
  saveResponseTemplate: async (template) => {
    try {
      if (!TokenManager.hasPermission('contact:update') && !TokenManager.hasPermission('admin')) {
        throw new Error('Unauthorized: Admin access required');
      }
      
      const response = await api.post('/api/v1/contact/templates', template);
      apiEvents.emit('contact:template_saved', response.data);
      return response.data;
    } catch (error) {
      console.error('[ContactAPI] Save response template error:', error);
      throw error;
    }
  },
  
  // ===================== UTILITY FUNCTIONS =====================
  
  /**
   * Get available contact status options
   */
  getContactStatusOptions: () => CONTACT_STATUS_OPTIONS,
  
  /**
   * Get contact category options
   */
  getContactCategoryOptions: () => CONTACT_CATEGORY_OPTIONS,
  
  /**
   * Get priority level options
   */
  getPriorityOptions: () => PRIORITY_OPTIONS,
  
  /**
   * Validate contact form data client-side (public method)
   */
  validateContactForm,
  
  /**
   * Format date for display
   */
  formatDate: (date, format = 'relative') => {
    const dateObj = date instanceof Date ? date : new Date(date);
    
    if (isNaN(dateObj.getTime())) {
      return 'Invalid date';
    }
    
    if (format === 'relative') {
      const now = new Date();
      const diffMs = now - dateObj;
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMs / 3600000);
      const diffDays = Math.floor(diffMs / 86400000);
      
      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays < 7) return `${diffDays}d ago`;
      
      return dateObj.toLocaleDateString();
    }
    
    if (format === 'short') {
      return dateObj.toLocaleDateString() + ' ' + dateObj.toLocaleTimeString([], { 
        hour: '2-digit', 
        minute: '2-digit' 
      });
    }
    
    return dateObj.toLocaleString();
  },
  
  /**
   * Sanitize message content for display
   */
  sanitizeMessage: (content) => {
    if (!content) return '';
    
    // Basic HTML escaping
    let sanitized = content
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;')
      .replace(/\//g, '&#x2F;');
    
    // Preserve line breaks
    sanitized = sanitized.replace(/\n/g, '<br>');
    
    return sanitized;
  },
  
  /**
   * Subscribe to contact events
   */
  on: (event, callback) => {
    apiEvents.on(`contact:${event}`, callback);
  },
  
  /**
   * Unsubscribe from contact events
   */
  off: (event, callback) => {
    apiEvents.off(`contact:${event}`, callback);
  },
  
  /**
   * Initialize contact module
   */
  initialize: async () => {
    try {
      // Check if user has contact access permissions
      const user = TokenManager.getUserInfo();
      
      if (user && (TokenManager.hasPermission('contact:read') || TokenManager.hasPermission('admin'))) {
        // Subscribe to real-time updates if available
        apiEvents.emit('contact:initialized', { 
          user: user.id,
          permissions: TokenManager.getPermissions(),
          timestamp: new Date().toISOString()
        });
        
        return {
          success: true,
          hasAccess: true,
          permissions: TokenManager.getPermissions().filter(p => p.startsWith('contact:'))
        };
      }
      
      return {
        success: true,
        hasAccess: false,
        permissions: []
      };
    } catch (error) {
      console.error('[ContactAPI] Initialize error:', error);
      return {
        success: false,
        error: error.message,
        hasAccess: false
      };
    }
  },
  
  /**
   * Generate Excel report locally (fallback method)
   * Uses sheetjs library (secure version)
   */
  generateLocalExcelReport: async (messages, options = {}) => {
    try {
      // Dynamically import sheetjs (tree-shakeable)
      const XLSX = await import('sheetjs');
      
      const workbook = XLSX.utils.book_new();
      
      // Prepare data
      const data = messages.map(msg => [
        msg.id || '',
        msg.name || '',
        msg.email || '',
        msg.subject || '',
        msg.message?.substring(0, 100) || '',
        msg.category || '',
        msg.priority || '',
        msg.status || '',
        msg.createdAt ? new Date(msg.createdAt).toLocaleDateString() : '',
        msg.updatedAt ? new Date(msg.updatedAt).toLocaleDateString() : ''
      ]);
      
      // Add headers
      const headers = ['ID', 'Name', 'Email', 'Subject', 'Message', 'Category', 'Priority', 'Status', 'Created', 'Updated'];
      const worksheetData = [headers, ...data];
      
      const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
      
      // Apply styles and formatting
      const colWidths = [
        { wch: 15 }, // ID
        { wch: 20 }, // Name
        { wch: 25 }, // Email
        { wch: 30 }, // Subject
        { wch: 40 }, // Message
        { wch: 15 }, // Category
        { wch: 12 }, // Priority
        { wch: 12 }, // Status
        { wch: 12 }, // Created
        { wch: 12 }  // Updated
      ];
      
      worksheet['!cols'] = colWidths;
      
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Contact Messages');
      
      // Generate Excel file
      const excelBuffer = XLSX.write(workbook, { 
        bookType: 'xlsx', 
        type: 'array' 
      });
      
      const timestamp = new Date().toISOString().split('T')[0];
      const filename = `assessly_contacts_${timestamp}.xlsx`;
      
      return {
        data: excelBuffer,
        contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        filename
      };
    } catch (error) {
      console.error('[ContactAPI] Local Excel generation error:', error);
      throw new Error(`Failed to generate local Excel report: ${error.message}`);
    }
  }
};

export default contactApi;
