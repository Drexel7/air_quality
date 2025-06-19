import { render, screen } from '@testing-library/react';
import App from './App';

// Mock axios to prevent API calls during testing
jest.mock('axios');

test('renders air quality monitor title', () => {
  render(<App />);
  const titleElement = screen.getByText(/Air Quality Monitor/i);
  expect(titleElement).toBeInTheDocument();
});