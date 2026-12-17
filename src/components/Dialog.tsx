import {useLayoutEffect, useRef, type ReactNode} from 'react';

interface Props {
    titleId: string;
    children: ReactNode;
    onDismiss: () => void;
    detail?: boolean;
}

export default function Dialog({titleId, children, onDismiss, detail}: Props) {
    const ref = useRef<HTMLDialogElement>(null);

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
                   onCancel={event => {
                       event.preventDefault();
                       onDismiss();
                   }}>
        {children}
    </dialog>;
}
