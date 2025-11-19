import React from 'react';

const GoogleDriveIcon: React.FC<{ className?: string }> = ({ className }) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 48 48"
      className={className}
      fill="currentColor"
    >
      <path d="M34.4 6H13.6C12.72 6 12 6.72 12 7.6V15.4L24 36L36 15.4V7.6C36 6.72 35.28 6 34.4 6Z" fill="#3777E3" />
      <path d="M6 18L18 39.8L24 30L6 18Z" fill="#3777E3" />
      <path d="M42 18L30 39.8L24 30L42 18Z" fill="#FFC107" />
      <path d="M24 30L12 15.4H36L24 30Z" fill="#1fa463" />
    </svg>
  );
};

export default GoogleDriveIcon;
