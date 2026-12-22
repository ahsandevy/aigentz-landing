import { useEffect, useRef } from 'react'

// The original landing-page markup remains the source of truth while the
// interaction layer is progressively being decomposed into React components.
// Keeping it in the DOM means existing deep links and accessible copy survive
// the migration without a visual or behavioral regression.
export default function App() {
  const pageRef = useRef(null)
  const markup = typeof document !== 'undefined'
    ? (document.getElementById('legacy-markup')?.textContent || '')
    : ''

  useEffect(() => {
    const scripts = ['/config.js', '/main.js', '/booking.js']
    const loaded = scripts.map((src) => {
      const script = document.createElement('script')
      script.src = src
      script.defer = true
      document.body.appendChild(script)
      return script
    })
    return () => loaded.forEach((script) => script.remove())
  }, [])

  return <div ref={pageRef} id="react-page" dangerouslySetInnerHTML={{ __html: markup }} />
}
