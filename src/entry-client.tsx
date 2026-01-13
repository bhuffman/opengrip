import ReactDOM from 'react-dom/client'
import { RouterProvider, createBrowserRouter } from 'react-router-dom'
import { routes } from './routes'
import './index.css'
import 'katex/dist/katex.min.css'
import 'highlight.js/styles/github.css'

const router = createBrowserRouter(routes)

ReactDOM.hydrateRoot(document.getElementById('root')!, <RouterProvider router={router} />)
