import {
    DecoratorNode,
    type LexicalNode,
    type NodeKey,
    type SerializedLexicalNode,
    type Spread,
} from "lexical";
import { useContext, type ReactNode } from "react";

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
        return <ImageDecorator documentId={this.__documentId} alt={this.__alt} />;
    }
}

function ImageDecorator({
    documentId,
    alt,
}: {
    documentId: number;
    alt?: string;
}) {
    const images = useContext(RichTextImagesContext);

    return <RichTextImageValue documentId={documentId} alt={alt} images={images} />;
}

export function $createImageNode(documentId: number, alt?: string): ImageNode {
    return new ImageNode(documentId, alt);
}

export function $isImageNode(
    node: LexicalNode | null | undefined,
): node is ImageNode {
    return node instanceof ImageNode;
}
