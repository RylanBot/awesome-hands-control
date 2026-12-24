import { BrowserWindow } from 'electron';
import path from 'node:path';

import { ICON_SUFFIX, VITE_DEV_SERVER_URL } from '@common/constants/environment';

class MainWindow {
    private window: BrowserWindow | null = null;

    constructor() {
        this.createWindow();
    }

    private createWindow(): void {
        this.window = new BrowserWindow({
            icon: path.join(process.env.VITE_PUBLIC!, `/images/icons/MainWindow.${ICON_SUFFIX}`),
            webPreferences: {
                preload: path.join(__dirname, 'preload.mjs'),
                nodeIntegration: false,
                contextIsolation: true,
                backgroundThrottling: false
            },
            autoHideMenuBar: true,
            frame: process.platform === 'darwin',
            ...(process.platform === 'darwin' ? {
                titleBarStyle: 'hidden' as const,
                // Center the 14px native buttons within the 28px title bar.
                trafficLightPosition: { x: 16, y: 7 },
                fullscreenable: false,
            } : {}),
            title: 'Awesome Hands',
            backgroundColor: '#e5e7eb',
            width: 850,
            height: 600,
            resizable: false
        });

        if (VITE_DEV_SERVER_URL) {
            this.window.loadURL(`${VITE_DEV_SERVER_URL}#/main`);
        } else {
            this.window.loadFile(path.join(process.env.DIST!, 'index.html'), { hash: '/main' });
        }

        this.window.on('closed', () => {
            this.window = null;
        });

        this.window.on('ready-to-show', () => {
            this.window?.webContents.send('identifyWindow', 'main');
        });
    }

    getWindow(): BrowserWindow | null {
        return this.window;
    }
}

export default MainWindow;
