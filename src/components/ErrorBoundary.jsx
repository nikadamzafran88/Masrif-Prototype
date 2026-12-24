import {Component} from 'react'
import {Button} from './ui'

/* A screen that crashes shows a way out instead of leaving the whole app blank. */
export class ErrorBoundary extends Component {
  state = {failed: false}
  static getDerivedStateFromError() {
    return {failed: true}
  }
  componentDidCatch(error) {
    console.error(error)
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="stack" role="alert">
        <h2>Something went wrong</h2>
        <p>This screen could not be shown. Your money and records are not affected.</p>
        <Button
          onClick={() => {
            location.assign('/')
          }}>
          Restart the app
        </Button>
      </div>
    )
  }
}
