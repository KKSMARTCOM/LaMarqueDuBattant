import React from 'react';

const loaderStyles = `
  @keyframes square-animation {
    0%    { left: 0;    top: 0;    }
    10.5% { left: 0;    top: 0;    }
    12.5% { left: 32px; top: 0;    }
    23%   { left: 32px; top: 0;    }
    25%   { left: 64px; top: 0;    }
    35.5% { left: 64px; top: 0;    }
    37.5% { left: 64px; top: 32px; }
    48%   { left: 64px; top: 32px; }
    50%   { left: 32px; top: 32px; }
    60.5% { left: 32px; top: 32px; }
    62.5% { left: 32px; top: 64px; }
    73%   { left: 32px; top: 64px; }
    75%   { left: 0;    top: 64px; }
    85.5% { left: 0;    top: 64px; }
    87.5% { left: 0;    top: 32px; }
    98%   { left: 0;    top: 32px; }
    100%  { left: 0;    top: 0;    }
  }
  .lmdb-loader { position: relative; width: 80px; height: 80px; }
  .lmdb-loader-sq {
    position: absolute; top: 0; left: 0;
    width: 15px; height: 15px;
    border-radius: 3px;
    background: rgb(211,211,211);
    animation: square-animation 10s ease-in-out infinite both;
  }
  .lmdb-loader-sq:nth-of-type(1)  { animation-delay: 0s; }
  .lmdb-loader-sq:nth-of-type(2)  { animation-delay: -1.4285714286s; }
  .lmdb-loader-sq:nth-of-type(3)  { animation-delay: -2.8571428571s; }
  .lmdb-loader-sq:nth-of-type(4)  { animation-delay: -4.2857142857s; }
  .lmdb-loader-sq:nth-of-type(5)  { animation-delay: -5.7142857143s; }
  .lmdb-loader-sq:nth-of-type(6)  { animation-delay: -7.1428571429s; }
  .lmdb-loader-sq:nth-of-type(7)  { animation-delay: -8.5714285714s; }
  .lmdb-loader-sq:nth-of-type(8)  { animation-delay: -10s; }
`;

const Loader = () => (
  <div className="min-h-screen flex items-center justify-center">
    <style dangerouslySetInnerHTML={{ __html: loaderStyles }} />
    <div className="lmdb-loader">
      {[...Array(8)].map((_, i) => (
        <div className="lmdb-loader-sq" key={i} />
      ))}
    </div>
    <h1 className="text-2xl mx-8 text-black/20 font-bold">Chargement...</h1>
  </div>
);

export default Loader;
