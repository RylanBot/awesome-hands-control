import { useEffect, useState } from 'react';

export default function useCameraCompactMode() {
    const [isCompact, setIsCompact] = useState(false);

    useEffect(() => {
        let active = true;
        let receivedChange = false;
        const unsubscribe = window.windowApi.onCameraCompactModeChange(compact => {
            receivedChange = true;
            setIsCompact(compact);
        });

        window.windowApi.getCameraCompactMode().then(compact => {
            if (active && !receivedChange) setIsCompact(compact);
        }).catch(error => console.error('Unable to read camera window mode:', error));

        return () => {
            active = false;
            unsubscribe();
        };
    }, []);

    return isCompact;
}
