import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <title>LuminaSign — Civic Inclusive Sign Language Platform</title>
        <meta
          name="description"
          content="LuminaSign: A UNESCO-aligned civic inclusive communication and real-time sign language accessibility platform (UN SDG 4 & SDG 10)."
        />
        <ScrollViewStyleReset />
        <style
          dangerouslySetInnerHTML={{
            __html: `
              html, body, #root {
                height: 100%;
                margin: 0;
                padding: 0;
                background-color: #F9F7F4;
                color: #1F2933;
                -webkit-font-smoothing: antialiased;
              }
              :focus-visible {
                outline: 2px solid #4A7C9B;
                outline-offset: 2px;
              }
            `,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
