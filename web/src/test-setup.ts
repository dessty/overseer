import { cleanup } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'

afterEach(() => {
  cleanup()
})

class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

window.ResizeObserver = ResizeObserver

if (!window.DOMMatrixReadOnly) {
  class DOMMatrixReadOnly {
    m22 = 1
  }
  window.DOMMatrixReadOnly = DOMMatrixReadOnly as unknown as typeof window.DOMMatrixReadOnly
}
