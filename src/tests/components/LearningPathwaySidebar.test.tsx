import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import '@testing-library/jest-dom';
import LearningPathwaySidebar from '../../components/LearningPathwaySidebar';

describe('LearningPathwaySidebar', () => {
  it('separates the playground link from the words around it', () => {
    render(
      <MemoryRouter>
        <LearningPathwaySidebar steps={[]} />
      </MemoryRouter>
    );

    const link = screen.getByRole('link', { name: 'Template Playground' });
    expect(link.parentElement).toHaveTextContent('Open the Template Playground in another tab');
  });
});
