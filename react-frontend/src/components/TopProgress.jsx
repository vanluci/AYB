import React, { useEffect, useState } from 'react';

export default function TopProgress({ loading }) {
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let timer;
    if (loading) {
      setVisible(true);
      setProgress(4);
      // increase progress slowly up to 90
      timer = setInterval(() => {
        setProgress(p => {
          if (p >= 90) return 90;
          return p + Math.random() * 6;
        });
      }, 200);
    } else {
      // finish to 100 then hide
      setProgress(100);
      timer = setTimeout(() => {
        setVisible(false);
        setProgress(0);
      }, 450);
    }
    return () => { clearInterval(timer); clearTimeout(timer); };
  }, [loading]);

  if (!visible) return null;

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, height: 4, zIndex: 60 }}>
      <div style={{ width: `${Math.max(2, Math.min(100, progress))}%`, height: '100%', background: 'linear-gradient(90deg,#059669,#10b981)', transition: 'width 200ms linear' }} />
    </div>
  );
}
