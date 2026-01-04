'use client';
import { ColorSchemeScript, mantineHtmlProps, MantineProvider, createTheme } from "@mantine/core";
import { ReactNode } from "react";

import "@mantine/core/styles.css";

export default function RootLayout ({
    children
}: {children: ReactNode}) {
    const theme = createTheme({
        primaryColor: "lime"
    })
    return (
        <html
            lang="ja"
            {...mantineHtmlProps}
        >
            <head>
                <ColorSchemeScript
                    defaultColorScheme="light"
                />
                {process.env.NODE_ENV !== "production" && (
                    <script
                        async
                        crossOrigin="anonymous"
                        src="https://unpkg.com/react-scan/dist/auto.global.js"
                    />
                )}
            </head>
            <body>
                <MantineProvider
                    defaultColorScheme="light"
                    theme={theme}
                >
                    {children}
                </MantineProvider>
            </body>
        </html>
    );
}