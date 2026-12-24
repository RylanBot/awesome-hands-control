import { ArrowsPointingInIcon, ArrowsPointingOutIcon, MinusIcon, XMarkIcon } from '@heroicons/react/24/outline';

export const MainWindowBar: React.FC = () => {
    const isMac = window.windowApi.platform === 'darwin';

    return (
        <header className="window-bar window-bar--main">
            {!isMac && (
                <div className="flex items-center gap-1.5">
                    <button
                        type="button"
                        className="window-bar__control"
                        title="Minimize"
                        onClick={() => window.windowApi.minimizeToTaskbar('main')}
                    >
                        <MinusIcon />
                    </button>
                    <button
                        type="button"
                        className="window-bar__control window-bar__control--close"
                        title="Quit Awesome Hands"
                        onClick={() => window.windowApi.close('main')}
                    >
                        <XMarkIcon />
                    </button>
                </div>
            )}
        </header>
    );
};

export const CameraWindowBar: React.FC<{ isCompact: boolean }> = ({ isCompact }) => {
    const isMac = window.windowApi.platform === 'darwin';
    const showClose = !isMac || isCompact;

    return (
        <header className="window-bar window-bar--camera">
            {showClose && isCompact && (
                <button
                    type="button"
                    className="window-bar__control window-bar__control--close"
                    title="Stop camera and close preview"
                    onClick={() => window.windowApi.close('camera')}
                >
                    <XMarkIcon />
                </button>
            )}
            <div className="ml-auto flex items-center gap-1.5">
                <button
                    type="button"
                    className="window-bar__control"
                    title={isCompact ? 'Restore full preview' : 'Enter floating preview'}
                    onClick={() => isCompact ? window.windowApi.resetCameraWindow() : window.windowApi.minimizeToCorner()}
                >
                    {isCompact ? <ArrowsPointingOutIcon /> : <ArrowsPointingInIcon />}
                </button>
                {showClose && !isCompact && (
                    <button
                        type="button"
                        className="window-bar__control window-bar__control--close"
                        title="Stop camera and close preview"
                        onClick={() => window.windowApi.close('camera')}
                    >
                        <XMarkIcon />
                    </button>
                )}
            </div>
        </header>
    );
};
