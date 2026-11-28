import React from 'react'
import { Alert } from '@servicenow/react-components/Alert'

interface Props {
    children?: React.ReactNode
}

interface State {
    message: string
}

/**
 * Without a boundary any render-time throw unmounts the whole tree and the
 * page goes blank. This keeps the failure visible instead.
 *
 * `props` is re-declared with `declare` (emits nothing) because the client
 * tsconfig does not enable esModuleInterop, so the inherited members of
 * React.Component are not visible here.
 */
export default class ErrorBoundary extends React.Component<Props, State> {
    declare props: Props
    state: State = { message: '' }

    static getDerivedStateFromError(error: any): State {
        return { message: (error && error.message) || String(error) }
    }

    componentDidCatch(error: any) {
        console.error('MyGraph canvas crashed:', error)
    }

    render() {
        if (this.state.message) {
            return (
                <main className="mg-start">
                    <h1 className="mg-start__title">MyGraph canvas</h1>
                    <Alert
                        status="critical"
                        content={'Die Oberfläche konnte nicht geladen werden: ' + this.state.message}
                    />
                    <p className="mg-muted">
                        Seite neu laden. Bleibt der Fehler bestehen, steht die Ursache in der Browser-Konsole.
                    </p>
                </main>
            )
        }
        return <>{this.props.children}</>
    }
}
