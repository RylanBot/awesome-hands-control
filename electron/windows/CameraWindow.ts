import { BrowserWindow, nativeImage, screen, Tray } from 'electron';
import type { Rectangle } from 'electron';
import { activeWindow } from 'get-windows';
import path from 'node:path';

import { ICON_SUFFIX, VITE_DEV_SERVER_URL } from '@common/constants/environment';

class CameraWindow {
    private window: BrowserWindow | null = null;
    private tray: Tray | null = null;

    private monitorIntervalId: NodeJS.Timeout | null = null;
    private compactMode = false;
    private normalBounds: Rectangle | null = null;
    private normalAlwaysOnTop = false;

    constructor() {
        this.createWindow();
    }

    private createWindow(): void {
        this.window = new BrowserWindow({
            icon: path.join(process.env.VITE_PUBLIC!, 'images/icons', `CameraWindow.${ICON_SUFFIX}`),
            webPreferences: {
                preload: path.join(__dirname, 'preload.mjs'),
                nodeIntegration: false,
                contextIsolation: true,
            },
            autoHideMenuBar: true,
            frame: process.platform === 'darwin',
            ...(process.platform === 'darwin' ? {
                titleBarStyle: 'hidden' as const,
                trafficLightPosition: { x: 16, y: 16 },
                fullscreenable: false,
            } : {}),
            title: 'Gesture Preview',
            backgroundColor: '#111827',
            width: 850,
            height: 600,
            skipTaskbar: true,
            resizable: false,
        });

        if (VITE_DEV_SERVER_URL) {
            this.window.loadURL(`${VITE_DEV_SERVER_URL}#/camera`);
        } else {
            this.window.loadFile(path.join(process.env.DIST!, 'index.html'), { hash: '/camera' });
        }

        this.createTray();

        this.window.on('ready-to-show', () => {
            this.window?.webContents.send('identifyWindow', 'camera');
            this.monitorIntervalId = this.runWindowMonitor();
        })

        this.window.on('closed', () => {
            if (this.monitorIntervalId) {
                clearInterval(this.monitorIntervalId);
            }
            this.window = null;
            if (this.tray) {
                this.tray.destroy();
                this.tray = null;
            }
        });
    }

    private createTray(): void {
        const isMac = process.platform === 'darwin';
        const trayIcon = path.join(process.env.VITE_PUBLIC!, 'images/icons',
            isMac ? 'CameraTrayMac.png' : 'CameraTray.png');
        // Keep one source file; display a 44px bitmap at 22pt on macOS.
        const image = isMac
            ? nativeImage.createFromBuffer(
                nativeImage.createFromPath(trayIcon).resize({ width: 44, height: 44 }).toPNG(),
                { scaleFactor: 2 })
            : trayIcon;
        this.tray = new Tray(image);
        this.tray.setToolTip('Awesome Hands');
    }

    private runWindowMonitor(): NodeJS.Timeout {
        let lastProcessName = "";
        const intervalId = setInterval(async () => {
            try {
                if (!this.window || this.window.isDestroyed()) {
                    clearInterval(intervalId);
                    return;
                }

                const windowInfo = await activeWindow();
                if (!windowInfo || !windowInfo.owner) return;

                const processName = windowInfo.owner.name;
                if (processName !== lastProcessName) {
                    // 只有在进程名称改变时才发送
                    this.window.webContents.send('transmitProcess', processName);
                    lastProcessName = processName;
                }
            } catch (error) {
                // log.error('runWindowMonitor', error);
            }
        }, 1000);

        return intervalId;
    }

    getWindow(): BrowserWindow | null {
        return this.window;
    }

    isCompactMode(): boolean {
        return this.compactMode;
    }

    setCompactMode(compact: boolean): void {
        const window = this.window;
        if (!window || window.isDestroyed() || compact === this.compactMode) return;

        if (compact) {
            this.normalBounds = window.getBounds();
            this.normalAlwaysOnTop = window.isAlwaysOnTop();
            const { workArea } = screen.getDisplayMatching(this.normalBounds);
            const width = Math.min(280, workArea.width);
            const height = Math.min(200, workArea.height);
            window.setBounds({
                x: workArea.x + Math.max(0, workArea.width - width - 16),
                y: workArea.y + Math.max(0, workArea.height - height - 16),
                width,
                height,
            });
            window.setAlwaysOnTop(true);
        } else if (this.normalBounds) {
            // Keep the restored window visible if a display was disconnected.
            const { workArea } = screen.getDisplayMatching(this.normalBounds);
            const width = Math.min(this.normalBounds.width, workArea.width);
            const height = Math.min(this.normalBounds.height, workArea.height);
            window.setBounds({
                x: Math.max(workArea.x, Math.min(this.normalBounds.x, workArea.x + workArea.width - width)),
                y: Math.max(workArea.y, Math.min(this.normalBounds.y, workArea.y + workArea.height - height)),
                width,
                height,
            });
            window.setAlwaysOnTop(this.normalAlwaysOnTop);
        }

        if (process.platform === 'darwin') {
            window.setWindowButtonVisibility(!compact);
        }
        this.compactMode = compact;
        window.webContents.send('cameraCompactModeChanged', compact);
    }

    getTray(): Tray | null {
        return this.tray;
    }
}

export default CameraWindow;
