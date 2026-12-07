import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base: './' 让构建产物可以放到任意子路径（GitHub Pages / 对象存储）
export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    host: true,
    port: 5180,
    watch: {
      // 编辑器做原子写入时会短暂生成 .xxx.tmpdir/，避免 dev server 监听报 EBUSY
      ignored: ['**/.*.tmpdir/**', '**/*.tmp'],
    },
  },
})