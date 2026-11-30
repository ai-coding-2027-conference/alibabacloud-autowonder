import React from 'react';
import ReactDOM from 'react-dom/client';
import { InspectProvider } from '@uxerjs/universal-inspector/react';
import { App } from './app/App';
import { ContentErrorBoundary } from './shared/components/ContentErrorBoundary';
import { LocaleProvider } from './shared/i18n/LocaleProvider';


ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <LocaleProvider>
      <ContentErrorBoundary>
        <InspectProvider>
          <App />
        </InspectProvider>
      </ContentErrorBoundary>
    </LocaleProvider>
  </React.StrictMode>,
);
