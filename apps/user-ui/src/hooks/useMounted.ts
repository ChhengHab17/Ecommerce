import { useEffect, useState } from 'react';

// The cart is read from localStorage after the first render, so pages that depend on it
// wait until mounted instead of briefly showing an empty cart.
const useMounted = () => {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
};

export default useMounted;
