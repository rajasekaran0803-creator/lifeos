export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        lime: { DEFAULT: '#CADB78' }, lav: { DEFAULT: '#ABA1D9' }, ink: 'var(--ink)',
        bg: 'var(--bg)', sf: 'var(--sf)', sf2: 'var(--sf2)', bd: 'var(--bd)', tx: 'var(--tx)', mu: 'var(--mu)',
        amber: { DEFAULT: '#F6D989' }, danger: '#EF4444', ok: '#10B981'
      },
      fontFamily: { sans: ['Manrope', 'Inter', 'system-ui', 'sans-serif'] },
      borderRadius: { card: '32px' }
    }
  },
  plugins: []
}
