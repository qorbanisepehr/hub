import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import IconX from "@tabler/icons-react/icons/IconX";
import {
    $getNodeByKey,
    DecoratorNode,
    type LexicalNode,
    type NodeKey,
    type SerializedLexicalNode,
    type Spread,
} from "lexical";
import { useContext, type ReactNode } from "react";

import { t } from "@/lib/i18n";
import { RichTextImagesContext, RichTextImageValue } from "./rich-text-image";

type SerializedImageNode = Spread<
    { document_id: number; alt?: string },
    SerializedLexicalNode
>;

/**
 * An image in the minutes is a reference to a hub Document, never a data URL
 * or an external link: `document_id` is what the server's allowlist checks and
 * what the Document domain's own serving route authorizes on read.
 */
export class ImageNode extends DecoratorNode<ReactNode> {
    __documentId: number;
    __alt: string | undefined;

    constructor(documentId: number, alt?: string, key?: NodeKey) {
        super(key);
        this.__documentId = documentId;
        this.__alt = alt;
    }

    static getType(): string {
        return "image";
    }

    static clone(node: ImageNode): ImageNode {
        return new ImageNode(node.__documentId, node.__alt, node.__key);
    }

    static importJSON(json: SerializedImageNode): ImageNode {
        return new ImageNode(json.document_id, json.alt);
    }

    exportJSON(): SerializedImageNode {
        return {
            type: "image",
            version: 1,
            document_id: this.__documentId,
            ...(this.__alt !== undefined ? { alt: this.__alt } : {}),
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

    decorate(): ReactNode {
        return (
            <ImageDecorator
                nodeKey={this.getKey()}
                documentId={this.__documentId}
                alt={this.__alt}
            />
        );
    }
}

function ImageDecorator({
    nodeKey,
    documentId,
    alt,
}: {
    nodeKey: string;
    documentId: number;
    alt?: string;
}) {
    const images = useContext(RichTextImagesContext);
    const [editor] = useLexicalComposerContext();
    const removeLabel = t("boardMeetings.richText.removeImage");

    return (
        <span className="relative inline-block max-w-full">
            <RichTextImageValue documentId={documentId} alt={alt} images={images} />
            <button
                type="button"
                aria-label={removeLabel}
                title={removeLabel}
                onClick={() =>
                    editor.update(() => {
                        $getNodeByKey(nodeKey)?.remove();
                    })
                }
                className="bg-background/90 text-muted-foreground hover:text-foreground focus-visible:ring-ring absolute end-1 top-1 rounded border p-1 shadow-xs focus-visible:ring-2"
            >
                <IconX className="size-3.5" />
            </button>
        </span>
    );
}

export function $createImageNode(documentId: number, alt?: string): ImageNode {
    return new ImageNode(documentId, alt);
}

export function $isImageNode(
    node: LexicalNode | null | undefined,
): node is ImageNode {
    return node instanceof ImageNode;
}
