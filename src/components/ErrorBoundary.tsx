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
      message: error.message || 'Ocurrió un error inesperado en la aplicación.',
    };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#f4f7f5] p-6">
          <div className="max-w-lg w-full bg-white border border-[#e5ebe7] rounded-2xl p-8">
            <p className="text-xs font-semibold tracking-wider text-[#a83d38] uppercase mb-2">
              Error de aplicación
            </p>
            <h1 className="text-2xl font-bold text-[#172a25] mb-3">
              No se pudo completar la operación
            </h1>
            <p className="text-sm text-[#52665c] mb-6 leading-relaxed break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-[#123b32] text-white text-sm font-semibold hover:bg-[#194f3e] transition-colors"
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
