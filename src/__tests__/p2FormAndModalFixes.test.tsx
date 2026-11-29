import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { ContactPage } from '../pages/ContactPage';
import { PincodeChecker } from '../components/product/PincodeChecker';
import { api, ApiError } from '../services/apiClient';

function renderWithRouter(ui: React.ReactElement) {
  return render(
    <HelmetProvider>
      <MemoryRouter>{ui}</MemoryRouter>
    </HelmetProvider>
  );
}

describe('P2 storefront honest forms & controls', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('ContactPage submits to /support/tickets and displays ticket reference on success', async () => {
    const postSpy = vi.spyOn(api, 'post').mockResolvedValueOnce({ ticketNumber: 'TCK-123456' });

    renderWithRouter(<ContactPage />);

    fireEvent.change(screen.getByPlaceholderText(/e\.g\. Rahul Sharma/i), {
      target: { value: 'Aarav Mehta' },
    });
    fireEvent.change(screen.getByPlaceholderText(/e\.g\. rahul@example\.com/i), {
      target: { value: 'aarav@example.com' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Tell us how our concierge team can assist you/i), {
      target: { value: 'Need sizing help for the China Jacquard polo.' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Submit Inquiry/i }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith(
        '/support/tickets',
        expect.objectContaining({
          customerName: 'Aarav Mehta',
          customerEmail: 'aarav@example.com',
          message: 'Need sizing help for the China Jacquard polo.',
        })
      );
      expect(screen.getByText(/Reference: TCK-123456/i)).toBeInTheDocument();
    });
  });

  it('ContactPage shows an honest error alert instead of faking success when /support/tickets fails', async () => {
    vi.spyOn(api, 'post').mockRejectedValueOnce(new ApiError(0, 'Network error or backend offline'));

    renderWithRouter(<ContactPage />);

    fireEvent.change(screen.getByPlaceholderText(/e\.g\. Rahul Sharma/i), {
      target: { value: 'Aarav Mehta' },
    });
    fireEvent.change(screen.getByPlaceholderText(/e\.g\. rahul@example\.com/i), {
      target: { value: 'aarav@example.com' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Tell us how our concierge team can assist you/i), {
      target: { value: 'Checking order status.' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Submit Inquiry/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Unable to submit online right now/i);
    });
    expect(screen.queryByText(/Message Sent Successfully/i)).not.toBeInTheDocument();
  });

  it('PincodeChecker reports estimated delivery synchronously without a timer lie', () => {
    render(<PincodeChecker />);

    fireEvent.change(screen.getByPlaceholderText(/Enter 6-digit PIN code/i), {
      target: { value: '400001' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^Check$/i }));

    expect(screen.getByText(/PIN format verified/i)).toBeInTheDocument();
    expect(screen.getByText(/COD availability confirmed at checkout/i)).toBeInTheDocument();
  });
});
