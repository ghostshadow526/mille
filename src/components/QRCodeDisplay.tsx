import React from 'react';
import QRCode from 'qrcode.react';

interface QRCodeDisplayProps {
  value: string;
  size?: number;
  level?: 'L' | 'M' | 'Q' | 'H';
  includeMargin?: boolean;
}

const QRCodeDisplay: React.FC<QRCodeDisplayProps> = ({ 
  value, 
  size = 128, 
  level = 'M', 
  includeMargin = true 
}) => {
  if (!value) {
    return (
      <div className="qr-placeholder" style={{ width: size, height: size }}>
        <p>No QR Code</p>
      </div>
    );
  }

  return (
    <div className="qr-code-container">
      <QRCode
        value={value}
        size={size}
        level={level}
        includeMargin={includeMargin}
        renderAs="svg"
      />
      <p className="qr-value">{value}</p>
    </div>
  );
};

export default QRCodeDisplay;