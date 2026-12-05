import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Ocurrió un error inesperado al sincronizar con la base de datos.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Ábaco ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface flex items-center justify-center p-6">
          <div className="max-w-md w-full glass-3d rounded-2xl p-gutter-xl flex flex-col gap-gutter-md">
            <h1 className="font-headline text-headline-md text-light-error dark:text-dark-error">
              Error de conexión o permisos
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              No se pudo completar la operación solicitada con Firebase Firestore.
            </p>
            <div className="neu-well rounded-xl p-gutter-md font-mono text-mono-sm break-words max-h-40 overflow-y-auto">
              {this.state.message}
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="py-2.5 px-4 rounded-xl clay-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer"
            >
              Recargar aplicación
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
