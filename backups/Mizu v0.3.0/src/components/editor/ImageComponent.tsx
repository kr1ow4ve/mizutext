import React from 'react';
import { NodeViewWrapper, type NodeViewProps } from '@tiptap/react';

export const ImageComponent: React.FC<NodeViewProps> = ({
  node,
  editor,
  getPos,
  deleteNode,
}) => {
  const src = node.attrs.src;
  const alt = node.attrs.alt || node.attrs.title || 'Изображение';

  const handleAddLineBelow = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (typeof getPos === 'function') {
      const pos = getPos();
      const insertPos = pos + node.nodeSize;
      editor
        .chain()
        .focus()
        .insertContentAt(insertPos, { type: 'paragraph' })
        .run();
    }
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    deleteNode();
  };

  return (
    <NodeViewWrapper className="mizu-media-card">
      <div className="mizu-media-header">
        <div className="mizu-media-title-wrap">
          <span>🖼️</span>
          <span className="mizu-media-title truncate max-w-[260px]">{alt}</span>
        </div>
        <div className="mizu-media-actions">
          <button
            type="button"
            className="mizu-media-btn"
            title="Добавить новую строку под изображением"
            onClick={handleAddLineBelow}
          >
            + Текст ниже
          </button>
          <button
            type="button"
            className="mizu-media-btn mizu-media-btn-danger"
            title="Удалить изображение из заметки"
            onClick={handleDelete}
          >
            ✕ Удалить
          </button>
        </div>
      </div>
      <div className="mizu-media-body">
        <img
          src={src}
          alt={alt}
          title={alt}
          className="mizu-editor-image"
          loading="lazy"
        />
      </div>
    </NodeViewWrapper>
  );
};
