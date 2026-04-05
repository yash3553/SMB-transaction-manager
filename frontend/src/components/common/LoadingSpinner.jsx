import React from 'react';

const LoadingSpinner = ({ size = 'md', fullPage = false }) => {
  const sizeClasses = { sm: 'w-4 h-4', md: 'w-8 h-8', lg: 'w-12 h-12' };

  const spinner = (
    <div className={`${sizeClasses[size]} border-2 border-primary-200 dark:border-primary-900 border-t-primary-600 rounded-full animate-spin`} />
  );

  if (fullPage) {
    return (
      <div className="flex items-center justify-center h-full min-h-[400px]">
        {spinner}
      </div>
    );
  }
  return spinner;
};

export default LoadingSpinner;
