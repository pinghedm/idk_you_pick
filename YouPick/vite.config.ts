import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import checker from 'vite-plugin-checker'

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [react(), checker({ typescript: true })],
    resolve: { tsconfigPaths: true },
    server: { port: 3000 },
    build: {
        rolldownOptions: {
            output: {
                // these change less often than our code, so browsers can keep them cached
                codeSplitting: {
                    groups: [
                        {
                            name: 'react',
                            test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/,
                        },
                        { name: 'firebase', test: /node_modules[\\/](@firebase|firebase)[\\/]/ },
                    ],
                },
            },
        },
    },
})
