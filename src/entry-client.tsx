import { createRoot, hydrateRoot } from 'react-dom/client'
import { RouterProvider, createBrowserRouter } from 'react-router-dom'
import { routes } from './routes'
import './index.css'
import 'katex/dist/katex.min.css'
import 'highlight.js/styles/github.css'

const router = createBrowserRouter(routes)
const container = document.getElementById('root')

if (container) {
  const onlyCommentNode =
    container.childNodes.length === 1 && container.childNodes[0].nodeType === Node.COMMENT_NODE

  if (container.hasChildNodes() && !onlyCommentNode) {
    hydrateRoot(container, <RouterProvider router={router} />)
  } else {
    createRoot(container).render(<RouterProvider router={router} />)
  }
}
