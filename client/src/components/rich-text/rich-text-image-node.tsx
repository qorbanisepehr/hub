import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
    IconAlignCenter,
    IconAlignLeft,
    IconAlignRight,
    IconEdit,
    IconX,
} from "@tabler/icons-react";
import {
    $getNodeByKey,
    DecoratorNode,
    type LexicalNode,
    type NodeKey,
    type SerializedLexicalNode,
    type Spread,
} from "lexical";
import {
    useContext,
    useEffect,
    useRef,
    useState,
    type PointerEvent as ReactPointerEvent,
    type ReactNode,
} from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";
import {
    RichTextImagesContext,
    RichTextImageValue,
    richTextImageJustify,
} from "./rich-text-image";
import type { RichTextImageAlign } from "./rich-text-model";

type SerializedImageNode = Spread<
    {
        document_id: number;
        alt?: string;
        width?: number;
        align?: RichTextImageAlign;
    },
    SerializedLexicalNode
>;

const WIDTH_PRESETS = [25, 50, 75, 100] as const;

/**
 * An image in the minutes is a reference to a hub Document, never a data URL
 * or an external link: `document_id` is what the server's allowlist checks and
 * what the Document domain's own serving route authorizes on read.
 */
export class ImageNode extends DecoratorNode<ReactNode> {
    __documentId: number;
    __alt: string | undefined;
    __width: number | undefined;
    __align: RichTextImageAlign | undefined;

    constructor(
        documentId: number,
        alt?: string,
        width?: number,
        align?: RichTextImageAlign,
        key?: NodeKey,
    ) {
        super(key);
        this.__documentId = documentId;
        this.__alt = alt;
        this.__width = width;
        this.__align = align;
    }

    static getType(): string {
        return "image";
    }

    static clone(node: ImageNode): ImageNode {
        return new ImageNode(
            node.__documentId,
            node.__alt,
            node.__width,
            node.__align,
            node.__key,
        );
    }

    static importJSON(json: SerializedImageNode): ImageNode {
        return new ImageNode(
            json.document_id,
            json.alt,
            json.width,
            json.align,
        );
    }

    exportJSON(): SerializedImageNode {
        return {
            type: "image",
            version: 1,
            document_id: this.__documentId,
            ...(this.__alt !== undefined ? { alt: this.__alt } : {}),
            ...(this.__width !== undefined ? { width: this.__width } : {}),
            ...(this.__align !== undefined ? { align: this.__align } : {}),
        };
    }

    createDOM(): HTMLElement {
        const div = document.createElement("div");
        div.className = "my-2";
        div.contentEditable = "false";
        return div;
    }

    updateDOM(): false {
        return false;
    }

    isInline(): false {
        return false;
    }

    getDocumentId(): number {
        return this.getLatest().__documentId;
    }

    getAlt(): string | undefined {
        return this.getLatest().__alt;
    }

    getWidth(): number | undefined {
        return this.getLatest().__width;
    }

    getAlign(): RichTextImageAlign | undefined {
        return this.getLatest().__align;
    }

    setDocumentId(documentId: number): void {
        this.getWritable().__documentId = documentId;
    }

    setAlt(alt: string | undefined): void {
        this.getWritable().__alt = alt;
    }

    setWidth(width: number | undefined): void {
        this.getWritable().__width = width;
    }

    setAlign(align: RichTextImageAlign | undefined): void {
        this.getWritable().__align = align;
    }

    decorate(): ReactNode {
        return (
            <ImageDecorator
                nodeKey={this.getKey()}
                documentId={this.__documentId}
                alt={this.__alt}
                width={this.__width}
                align={this.__align}
            />
        );
    }
}

function ImageDecorator({
    nodeKey,
    documentId,
    alt,
    width,
    align,
}: {
    nodeKey: string;
    documentId: number;
    alt?: string;
    width?: number;
    align?: RichTextImageAlign;
}) {
    const images = useContext(RichTextImagesContext);
    const [editor] = useLexicalComposerContext();
    const [panelOpen, setPanelOpen] = useState(false);
    const [draftAlt, setDraftAlt] = useState(alt ?? "");
    const [previewWidth, setPreviewWidth] = useState<number | null>(null);
    const frameRef = useRef<HTMLDivElement>(null);

    useEffect(() => setDraftAlt(alt ?? ""), [alt]);

    const shownWidth = previewWidth ?? width;
    const justify = richTextImageJustify(align);
    const removeLabel = t("boardMeetings.richText.removeImage");

    function mutate(update: (node: ImageNode) => void) {
        editor.update(() => {
            const node = $getNodeByKey(nodeKey);

            if ($isImageNode(node)) {
                update(node);
            }
        });
    }

    function commitAlt() {
        const next = draftAlt.trim();
        mutate((node) => node.setAlt(next === "" ? undefined : next));
    }

    function startResize(event: ReactPointerEvent<HTMLButtonElement>) {
        event.preventDefault();
        event.stopPropagation();

        const frame = frameRef.current;
        const content = frame?.closest("[contenteditable]");
        const box = frame?.querySelector<HTMLElement>("[data-image-box]");

        if (!frame || !content || !box) {
            return;
        }

        const containerWidth = content.getBoundingClientRect().width;

        if (containerWidth <= 0) {
            return;
        }

        const startPercent =
            (box.getBoundingClientRect().width / containerWidth) * 100;
        const startX = event.clientX;
        const rtl = getComputedStyle(frame).direction === "rtl";
        let next = startPercent;

        const onMove = (move: PointerEvent) => {
            const delta = rtl ? startX - move.clientX : move.clientX - startX;
            next = Math.min(
                100,
                Math.max(10, Math.round(startPercent + (delta / containerWidth) * 100)),
            );
            setPreviewWidth(next);
        };

        const onUp = () => {
            window.removeEventListener("pointermove", onMove);
            window.removeEventListener("pointerup", onUp);
            setPreviewWidth(null);
            const committed = Math.min(100, Math.max(10, Math.round(next)));
            mutate((node) => node.setWidth(committed));
        };

        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
    }

    return (
        <div ref={frameRef} className="group relative my-2">
            <div className={cn("flex", justify)}>
                <div
                    data-image-box
                    className="relative inline-block max-w-full"
                    style={
                        shownWidth !== undefined
                            ? { width: `${shownWidth}%` }
                            : undefined
                    }
                >
                    <RichTextImageValue
                        documentId={documentId}
                        alt={alt}
                        images={images}
                    />
                    <button
                        type="button"
                        aria-label={removeLabel}
                        title={removeLabel}
                        onClick={() => mutate((node) => node.remove())}
                        className="bg-background/90 text-muted-foreground hover:text-foreground focus-visible:ring-ring absolute end-1 top-1 rounded border p-1 shadow-xs focus-visible:ring-2"
                    >
                        <IconX className="size-3.5" />
                    </button>
                    <button
                        type="button"
                        aria-label={t("boardMeetings.richText.resizeImage")}
                        title={t("boardMeetings.richText.resizeImage")}
                        onPointerDown={startResize}
                        className="bg-background/90 text-muted-foreground hover:text-foreground focus-visible:ring-ring absolute end-1 bottom-1 flex size-4 cursor-nwse-resize items-center justify-center rounded border shadow-xs focus-visible:ring-2"
                    >
                        <span
                            aria-hidden
                            className="block size-2 border-b-2 border-e-2 border-current"
                        />
                    </button>
                </div>
            </div>

            <div className="bg-background/95 absolute start-1 top-1 z-10 flex items-center gap-0.5 rounded-md border p-0.5 shadow-xs">
                {WIDTH_PRESETS.map((preset) => (
                    <MiniButton
                        key={preset}
                        label={`${t("boardMeetings.richText.imageWidth")} ${preset.toLocaleString("fa-IR")}٪`}
                        active={shownWidth === preset}
                        onClick={() => mutate((node) => node.setWidth(preset))}
                    >
                        <span className="text-[10px] leading-none">
                            {preset.toLocaleString("fa-IR")}٪
                        </span>
                    </MiniButton>
                ))}
                <span aria-hidden className="bg-border mx-0.5 h-4 w-px" />
                <MiniButton
                    label={t("boardMeetings.richText.imageAlignStart")}
                    active={(align ?? "start") === "start"}
                    onClick={() => mutate((node) => node.setAlign("start"))}
                >
                    <IconAlignRight />
                </MiniButton>
                <MiniButton
                    label={t("boardMeetings.richText.imageAlignCenter")}
                    active={align === "center"}
                    onClick={() => mutate((node) => node.setAlign("center"))}
                >
                    <IconAlignCenter />
                </MiniButton>
                <MiniButton
                    label={t("boardMeetings.richText.imageAlignEnd")}
                    active={align === "end"}
                    onClick={() => mutate((node) => node.setAlign("end"))}
                >
                    <IconAlignLeft />
                </MiniButton>
                <span aria-hidden className="bg-border mx-0.5 h-4 w-px" />
                <MiniButton
                    label={t("boardMeetings.richText.imageEdit")}
                    active={panelOpen}
                    onClick={() => setPanelOpen((open) => !open)}
                >
                    <IconEdit />
                </MiniButton>
            </div>

            {panelOpen && (
                <div className="bg-popover absolute start-1 top-10 z-20 flex w-64 flex-col gap-2 rounded-md border p-2 shadow-md">
                    <label className="flex flex-col gap-1 text-xs">
                        <span className="text-muted-foreground">
                            {t("boardMeetings.richText.imageAlt")}
                        </span>
                        <Input
                            value={draftAlt}
                            dir="auto"
                            className="h-8 text-sm"
                            onChange={(event) => setDraftAlt(event.target.value)}
                            onBlur={commitAlt}
                            onKeyDown={(event) => {
                                if (event.key === "Enter") {
                                    event.preventDefault();
                                    commitAlt();
                                    setPanelOpen(false);
                                }
                            }}
                        />
                    </label>
                    <div className="flex flex-col gap-1 text-xs">
                        <span className="text-muted-foreground">
                            {t("boardMeetings.richText.imageReplace")}
                        </span>
                        <div className="flex max-h-28 flex-wrap gap-1 overflow-y-auto">
                            {Object.entries(images).map(([id, image]) => (
                                <button
                                    key={id}
                                    type="button"
                                    aria-label={image.name}
                                    title={image.name}
                                    aria-pressed={Number(id) === documentId}
                                    onClick={() =>
                                        mutate((node) => {
                                            const oldName = images[documentId]?.name;
                                            node.setDocumentId(Number(id));
                                            if (!alt || alt === oldName) {
                                                node.setAlt(image.name);
                                            }
                                        })
                                    }
                                    className={cn(
                                        "size-12 overflow-hidden rounded border",
                                        Number(id) === documentId &&
                                            "ring-primary ring-2",
                                    )}
                                >
                                    <img
                                        src={image.url}
                                        alt=""
                                        className="size-full object-cover"
                                    />
                                </button>
                            ))}
                        </div>
                    </div>
                    <div className="flex justify-end">
                        <Button
                            type="button"
                            size="sm"
                            onClick={() => {
                                setPanelOpen(false);
                                mutate((node) => node.remove());
                            }}
                        >
                            {removeLabel}
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}

function MiniButton({
    label,
    active,
    onClick,
    children,
}: {
    label: string;
    active?: boolean;
    onClick: () => void;
    children: ReactNode;
}) {
    return (
        <button
            type="button"
            aria-label={label}
            title={label}
            aria-pressed={active}
            onMouseDown={(event) => event.preventDefault()}
            onClick={onClick}
            className={cn(
                "text-muted-foreground hover:bg-accent hover:text-foreground flex size-6 items-center justify-center rounded [&_svg]:size-3.5",
                active === true && "bg-accent text-foreground",
            )}
        >
            {children}
        </button>
    );
}

export function $createImageNode(
    documentId: number,
    alt?: string,
    width?: number,
    align?: RichTextImageAlign,
): ImageNode {
    return new ImageNode(documentId, alt, width, align);
}

export function $isImageNode(
    node: LexicalNode | null | undefined,
): node is ImageNode {
    return node instanceof ImageNode;
}
