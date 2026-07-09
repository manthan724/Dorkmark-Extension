import { defineConfig } from 'vite';
import { resolve } from 'path';
import fs from 'fs';
import { copyFileSync, existsSync, unlinkSync, rmdirSync } from 'fs';
import { join } from 'path';

// Get all HTML files in the src/popup directory
const htmlFiles = fs.readdirSync('./src/popup').filter(file => file.endsWith('.html'));

// Create input object for JS files and CSS files
const input = {
  'background': resolve(__dirname, 'src/background.js'),
  'content': resolve(__dirname, 'src/content.js'),
};

// Add config.js explicitly to the input
input['config'] = resolve(__dirname, 'src/config.js');

// Add popup.js explicitly
if (existsSync('./src/popup/popup.js')) {
  input['popup'] = resolve(__dirname, 'src/popup/popup.js');
}

// Add popup.css explicitly
if (existsSync('./src/popup/popup.css')) {
  input['popup-styles'] = resolve(__dirname, 'src/popup/popup.css');
}

export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input,
      // Add this to your rollupOptions.output in vite.config.js
      format: 'iife', // This helps with the global scope issues
      globals: {
        'firebase/app': 'firebase',
        'firebase/auth': 'firebase'
      },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: '[name].js',
        assetFileNames: (assetInfo) => {
          // Ensure CSS files retain their original names
          if (assetInfo.name.endsWith('.css')) {
            return 'popup.css';
          }
          return '[name][extname]';
        },
        manualChunks: undefined,
      },
    },
  },
  plugins: [
    {
      name: 'handle-extension-files',
      closeBundle: () => {
        // Copy manifest.json
        copyFileSync('./manifest.json', './dist/manifest.json');
        
        // Copy icons from public folder
        try {
          const publicFiles = fs.readdirSync('./public');
          for (const file of publicFiles) {
            copyFileSync(`./public/${file}`, `./dist/${file}`);
          }
        } catch (error) {
          console.error('Error copying public files:', error);
        }
        
        // Copy HTML files to root of dist
        htmlFiles.forEach(file => {
          try {
            copyFileSync(`./src/popup/${file}`, `./dist/${file}`);
            console.log(`Copied ${file} to dist folder`);
          } catch (error) {
            console.error(`Error copying ${file}:`, error);
          }
        });
        
        // Copy CSS file if it exists and isn't already in dist
        if (existsSync('./src/popup/popup.css') && !existsSync('./dist/popup.css')) {
          try {
            copyFileSync('./src/popup/popup.css', './dist/popup.css');
            console.log('Copied popup.css to dist folder');
          } catch (error) {
            console.error('Error copying popup.css:', error);
          }
        }
        
        // Copy Firebase compat files if they exist in root
        
        
        // Remove any src directory if it exists in dist
        const srcDirInDist = join('./dist', 'src');
        if (existsSync(srcDirInDist)) {
          // Remove files recursively
          const removeDir = (dir) => {
            try {
              const entries = fs.readdirSync(dir);
              
              for (const entry of entries) {
                const entryPath = join(dir, entry);
                if (fs.statSync(entryPath).isDirectory()) {
                  removeDir(entryPath);
                } else {
                  unlinkSync(entryPath);
                }
              }
              
              rmdirSync(dir);
            } catch (error) {
              console.error(`Error removing directory ${dir}:`, error);
            }
          };
          
          removeDir(srcDirInDist);
          console.log('Removed src directory from dist');
        }
      }
    }
  ],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src')
    }
  }
});