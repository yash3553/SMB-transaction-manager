import { useState, useCallback } from 'react';
import toast from 'react-hot-toast';

/**
 * Generic hook to call an API function and track loading/error state.
 */
export const useApi = (apiFn, options = {}) => {
  const [data,    setData]    = useState(options.initialData ?? null);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState(null);

  const execute = useCallback(async (...args) => {
    setLoading(true);
    setError(null);
    try {
      const result = await apiFn(...args);
      setData(result.data ?? result);
      if (options.successMessage) toast.success(options.successMessage);
      options.onSuccess?.(result.data ?? result);
      return result;
    } catch (err) {
      const msg = err?.message || 'Something went wrong';
      setError(msg);
      if (options.showError !== false) toast.error(msg);
      options.onError?.(err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [apiFn]);

  return { data, loading, error, execute, setData };
};
