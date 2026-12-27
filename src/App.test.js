import { render, screen } from '@testing-library/react';
import App from './App';

test('renders navigation bar and homepage cards', () => {
  render(<App />);
  expect(screen.getByText(/Main/i)).toBeInTheDocument();
  expect(screen.getByText(/About/i)).toBeInTheDocument();
  expect(screen.getByText(/Title 1/i)).toBeInTheDocument();
});
