import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { DragDropContext } from '@hello-pangea/dnd';
import BlockEditor from './BlockEditor';

describe('BlockEditor', () => {
  it('saves "Same weight throughout"', () => {
    const onUpdateBlock = vi.fn();
    const { container } = render(
      <DragDropContext onDragEnd={() => {}}>
        <BlockEditor block={{ id: '1', block_id: 'B1', block_type: 'circuit' }} exercises={[]} setsByBlockExercise={{}} onUpdateBlock={onUpdateBlock} />
      </DragDropContext>
    );
    fireEvent.click(container.querySelector('.lucide-pencil').closest('button'));
    fireEvent.click(screen.getByLabelText('Same weight throughout'));
    fireEvent.click(screen.getByRole('button', { name: 'Save block' }));
    expect(onUpdateBlock).toHaveBeenCalledWith('1', expect.objectContaining({ shared_load: true }));
  });
});
