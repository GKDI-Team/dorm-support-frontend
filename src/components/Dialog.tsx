import {useLayoutEffect, useRef, type MouseEvent, type ReactNode} from 'react';

interface Props {
    titleId: string;
    children: ReactNode;
    onDismiss: () => void;
    detail?: boolean;
}

function isBackdrop(event: MouseEvent<HTMLDialogElement>) {
    if (event.target !== event.currentTarget) return false;
    const bounds = event.currentTarget.getBoundingClientRect();
    return event.clientX < bounds.left || event.clientX >= bounds.right ||
        event.clientY < bounds.top || event.clientY >= bounds.bottom;
}

export default function Dialog({titleId, children, onDismiss, detail}: Props) {
    const ref = useRef<HTMLDialogElement>(null);
    const startedOutside = useRef(false);

    useLayoutEffect(() => {
        const dialog = ref.current!;
        const opener = document.activeElement;
        dialog.showModal();
        return () => {
            dialog.close();
            if (opener instanceof HTMLElement && opener.isConnected && opener !== document.body) {
                opener.focus({preventScroll: true});
            } else {
                document.querySelector<HTMLElement>('.sort-button')?.focus({preventScroll: true});
            }
        };
    }, []);

    return <dialog ref={ref} aria-labelledby={titleId} className={detail ? 'detail-dialog' : undefined}
                   onPointerDown={event => {
                       startedOutside.current = !!detail && isBackdrop(event);
                   }}
                   onClick={event => {
                       if (startedOutside.current && isBackdrop(event)) onDismiss();
                   }}
                   onCancel={event => {
                       event.preventDefault();
                       onDismiss();
                   }}>
        {children}
    </dialog>;
}
