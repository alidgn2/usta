import { Component, type ReactNode } from 'react';
import { local } from './topics';

export const recoveryText = {
  title: local('Ekran nije učitan', 'Ekran yüklenemedi', 'Could not load this screen', 'Не удалось загрузить экран'),
  retry: local('Pokušajte ponovo', 'Yeniden dene', 'Try again', 'Попробовать снова'),
};

type Props = {
  children: ReactNode;
  fallback: (retry: () => void) => ReactNode;
  report: () => void;
};

export class RecoveryBoundary extends Component<Props> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.report(); }
  render() {
    return this.state.failed
      ? this.props.fallback(() => this.setState({ failed: false }))
      : this.props.children;
  }
}
