import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './app'
import ErrorBoundary from './components/ErrorBoundary'

const container = document.getElementById('root')
if (container) {
    ReactDOM.createRoot(container).render(
        <ErrorBoundary>
            <App />
        </ErrorBoundary>,
    )
}
