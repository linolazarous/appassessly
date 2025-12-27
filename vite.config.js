import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  base: "./", // Changed from "/" to "./" for Render compatibility
  
  plugins: [
    react(),

    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.ico", "logo.png", "robots.txt"],
      
      // Disable dev mode registration to avoid errors
      devOptions: {
        enabled: false,
        type: "module",
        navigateFallback: "index.html",
      },

      manifest: {
        id: "/",
        name: "Assessly",
        short_name: "Assessly",
        description: "AI-Powered Assessment Platform for creating, managing, and analyzing assessments.",
        theme_color: "#3f51b5",
        background_color: "#ffffff",
        display: "standalone",
        scope: "/",
        start_url: "/",
        orientation: "portrait-primary",
        icons: [
          { 
            src: "./logo.png", // Changed from absolute to relative
            sizes: "192x192", 
            type: "image/png",
            purpose: "any maskable"
          },
          { 
            src: "./logo.png", 
            sizes: "512x512", 
            type: "image/png",
            purpose: "any maskable"
          }
        ]
      },

      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,jpg,jpeg,woff2,webp,json}"],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024, // Reduced to 4MB
        cleanupOutdatedCaches: true,
        navigateFallback: null, // Changed to null for SPA
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "google-fonts-cache",
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365 // 1 year
              },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "gstatic-fonts-cache",
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365 // 1 year
              },
            },
          },
          {
            urlPattern: ({ request }) => request.destination === 'document',
            handler: "NetworkFirst",
            options: {
              cacheName: "documents",
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 30 // 30 days
              },
            },
          },
        ],
      },
      
      // Disable PWA in development to avoid console errors
      selfDestroying: process.env.NODE_ENV === 'development',
    }),
  ],

  build: {
    outDir: "dist",
    emptyOutDir: true,
    sourcemap: false,
    target: "es2020", // Changed from esnext
    minify: "terser", // Changed from esbuild for better compression
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
      },
    },
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ["react", "react-dom", "react-router-dom"],
          mui: ["@mui/material", "@mui/icons-material", "@emotion/react", "@emotion/styled"],
          utils: ["axios", "dayjs", "jwt-decode", "react-hot-toast"],
        },
        chunkFileNames: "assets/[name]-[hash].js",
        entryFileNames: "assets/[name]-[hash].js",
        assetFileNames: "assets/[name]-[hash].[ext]",
      },
    },
  },

  server: {
    port: 3000,
    host: true,
    headers: {
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": "*",
    },
    proxy: {
      '/api': {
        target: 'https://assesslyplatform-t49h.onrender.com',
        changeOrigin: true,
        secure: false,
      },
    },
  },

  preview: {
    port: 4173,
    host: true,
    headers: {
      "Cache-Control": "public, max-age=3600",
    },
  },

  define: {
    'import.meta.env.VITE_API_BASE_URL': JSON.stringify(process.env.VITE_API_BASE_URL || 'https://assesslyplatform-t49h.onrender.com'),
  },

  // Optimize deps
  optimizeDeps: {
    include: ['react', 'react-dom', 'react-router-dom'],
    exclude: ['vite-plugin-pwa'],
  },
});
