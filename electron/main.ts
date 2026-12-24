import { app, ipcMain, shell } from 'electron';
import log from 'electron-log/main';

import { readFileSync } from 'node:fs';
import path, { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { Shortcut } from '@common/types/config';

import { triggerMouse, triggerShortcut } from './helpers/robotService';
import { deleteAppConfig, deleteShortcutConfig, getLocalConfig, loadInitialConfig, toggleShortcutConfig, updateAppConfig, updateShortcutConfig } from './stores/configStore';

import CameraWindow from './windows/CameraWindow';
import MainWindow from './windows/MainWindow';

global.__filename = fileURLToPath(import.meta.url)
global.__dirname = dirname(__filename)

process.env.DIST = path.join(__dirname, '../dist'); // 指向 dist-electron
process.env.VITE_PUBLIC = app.isPackaged ? process.env.DIST : path.join(process.env.DIST, '../public');

process.on('uncaughtException', (error) => {
  log.error('uncaughtException', error);
});

let mainWindow: MainWindow | null = null;
let cameraWindow: CameraWindow | null = null;

app.whenReady().then(async () => {
  try {
    if (process.platform === 'darwin' && !app.isPackaged) {
      app.dock?.setIcon(path.join(process.env.VITE_PUBLIC!, 'images/icons/MainWindow.png'));
    }
    await loadInitialConfig();
    mainWindow = new MainWindow();
    app.on('activate', () => {
      const window = mainWindow?.getWindow();
      if (!window || window.isDestroyed()) {
        mainWindow = new MainWindow();
      } else {
        if (window.isMinimized()) window.restore();
        window.show();
        window.focus();
      }
    });
  } catch (error) {
    log.error("initialConfig", error);
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

/* -------------------------------------------------- */

// 关闭窗口
ipcMain.on('close', (_, windowName) => {
  if (windowName === 'main') {
    if (process.platform === 'darwin') {
      mainWindow?.getWindow()?.close();
    } else {
      app.quit();
    }
  }

  if (windowName === 'camera') {
    cameraWindow?.getWindow()?.close();
  }
});

// 最小化到任务栏
ipcMain.on('minimizeToTaskbar', (_, windowName) => {
  if (windowName === 'main') {
    mainWindow?.getWindow()?.minimize();
  }
});

// 开启摄像头
ipcMain.on('openCamera', () => {
  if (!cameraWindow?.getWindow()) {
    cameraWindow = new CameraWindow();
  } else {
    const window = cameraWindow.getWindow()!;
    if (window.isMinimized()) window.restore();
    window.show();
    window.focus();
  }
});

// 最小化到角落
ipcMain.on('minimizeToCorner', () => {
  try {
    cameraWindow?.setCompactMode(true);
  } catch (error) {
    log.error('minimizeToCorner', error);
  }
});

// 恢复相机窗口的位置
ipcMain.on('resetCameraWindow', () => {
  try {
    cameraWindow?.setCompactMode(false);
  } catch (error) {
    log.error('resetCameraWindow: ', error);
  }
});

ipcMain.handle('getCameraCompactMode', () => cameraWindow?.isCompactMode() ?? false);

// 读取初始化配置
ipcMain.handle('initialConfig', async () => {
  return getLocalConfig();
});

// 添加软件
ipcMain.handle('updateAppConfig', async (_, appName: string, base64Icon: string) => {
  updateAppConfig(appName, base64Icon);
});

// 删除软件
ipcMain.handle('deleteAppConfig', async (_, appName) => {
  deleteAppConfig(appName)
});

// 添加软件绑定的快捷键
ipcMain.handle('updateShortcutConfig', async (_, appName: string, shortcut: Shortcut) => {
  updateShortcutConfig(appName, shortcut);
});

// 删除快捷键
ipcMain.handle('deleteShortcutConfig', async (_, appName, shortcut: Shortcut) => {
  deleteShortcutConfig(appName, shortcut);
});

// 禁用快捷键
ipcMain.handle('toggleShortcutConfig', async (_, appName: string, shortcut: Shortcut) => {
  toggleShortcutConfig(appName, shortcut)
});

// 模拟键盘输入
ipcMain.on('triggerShortcut', (_, keyCombination: string) => {
  triggerShortcut(keyCombination);
});

// 处理鼠标移动
ipcMain.on('triggerMouse', (_, delta: { x: number, y: number }, isLeftHand) => {
  triggerMouse(delta, isLeftHand);
});

// 打开外部链接
ipcMain.on('openExternalLink', (_, url) => {
  shell.openExternal(url);
});

// 提取软件的 icon
ipcMain.handle('getBase64Icon', async (_, appPath) => {
  try {
    const icon = await app.getFileIcon(appPath, { size: "large" });
    return icon.toPNG().toString("base64");
  } catch (err) {
    log.error("getIconBase64: ", err);
  }
});

// 读取项目版本
ipcMain.handle('getProjectVersion', () => {
  const appPath = app.getAppPath();
  const packageJsonPath = path.join(appPath, 'package.json');
  const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf8'));
  return packageJson.version;
});
