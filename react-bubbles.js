// ==========================================================================
// REACT FLOATING GLASS BUBBLES & PROFILE BUBBLE RING ENGINE
// Built with React 18 UMD & Pure React State / Hooks Engine
// ==========================================================================

(function () {
  'use strict';

  if (!window.React || !window.ReactDOM) {
    console.warn('React or ReactDOM not loaded yet. Retrying...');
    setTimeout(initReactBubbles, 200);
    return;
  }

  initReactBubbles();

  function initReactBubbles() {
    const { useState, useEffect, useRef, useCallback } = window.React;

    // Web Audio Synthesized Bubble Pop Sound Effect
    const playPopSound = () => {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        const startFreq = 400 + Math.random() * 300;
        osc.frequency.setValueAtTime(startFreq, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(startFreq * 2.2, ctx.currentTime + 0.06);

        gain.gain.setValueAtTime(0.25, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.07);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start();
        osc.stop(ctx.currentTime + 0.07);
      } catch (e) {
        // Ignore audio policy restrictions if uninitialized
      }
    };

    // Helper: Generate Random Bubble Object
    const createBubble = (id, customY = null) => {
      const windowWidth = window.innerWidth || 1200;
      const windowHeight = window.innerHeight || 800;
      const size = Math.floor(18 + Math.random() * 48); // 18px to 66px
      return {
        id: id || Math.random().toString(36).substr(2, 9),
        x: Math.random() * windowWidth,
        y: customY !== null ? customY : windowHeight + Math.random() * 300,
        size: size,
        speed: 0.6 + Math.random() * 1.4, // rise speed px/frame
        swayAmp: 15 + Math.random() * 35, // sway horizontal amplitude
        swayFreq: 0.008 + Math.random() * 0.015, // sway speed
        swayOffset: Math.random() * Math.PI * 2,
        opacity: 0.65 + Math.random() * 0.3,
        vx: 0,
        vy: 0
      };
    };

    // ==========================================================================
    // 1. FLOATING BUBBLES BACKGROUND REACT COMPONENT
    // ==========================================================================
    const FloatingBubbles = () => {
      const BUBBLE_COUNT = 32;
      const [bubbles, setBubbles] = useState([]);
      const [particles, setParticles] = useState([]);
      const [ripples, setRipples] = useState([]);
      const mouseRef = useRef({ x: -1000, y: -1000 });
      const animFrameRef = useRef(null);
      const timeRef = useRef(0);

      // Initialize Bubbles
      useEffect(() => {
        const initialBubbles = [];
        const windowHeight = window.innerHeight || 800;
        for (let i = 0; i < BUBBLE_COUNT; i++) {
          initialBubbles.push(createBubble(`init-${i}`, Math.random() * windowHeight));
        }
        setBubbles(initialBubbles);
      }, []);

      // Track Mouse Position for Interactive Repulsion
      useEffect(() => {
        const handleMouseMove = (e) => {
          mouseRef.current = { x: e.clientX, y: e.clientY };
        };
        window.addEventListener('mousemove', handleMouseMove);
        return () => window.removeEventListener('mousemove', handleMouseMove);
      }, []);

      // Main Animation Frame Loop
      useEffect(() => {
        const updatePhysics = () => {
          timeRef.current += 1;
          const windowWidth = window.innerWidth || 1200;
          const windowHeight = window.innerHeight || 800;
          const mx = mouseRef.current.x;
          const my = mouseRef.current.y;

          setBubbles((prevBubbles) =>
            prevBubbles.map((b) => {
              let newY = b.y - b.speed;
              let swayX = Math.sin(timeRef.current * b.swayFreq + b.swayOffset) * (b.swayAmp * 0.05);
              let newX = b.x + swayX;

              // Mouse Repulsion Force
              const distX = newX - mx;
              const distY = newY - my;
              const distSq = distX * distX + distY * distY;
              const repulseRadius = 120;

              if (distSq < repulseRadius * repulseRadius && distSq > 0) {
                const dist = Math.sqrt(distSq);
                const force = (repulseRadius - dist) / repulseRadius;
                newX += (distX / dist) * force * 5;
                newY += (distY / dist) * force * 5;
              }

              // Reset when floating off top
              if (newY < -b.size * 2) {
                return createBubble(b.id, windowHeight + 40);
              }

              // Wrap horizontal bounds
              if (newX < -50) newX = windowWidth + 30;
              if (newX > windowWidth + 50) newX = -30;

              return { ...b, x: newX, y: newY };
            })
          );

          animFrameRef.current = requestAnimationFrame(updatePhysics);
        };

        animFrameRef.current = requestAnimationFrame(updatePhysics);
        return () => cancelAnimationFrame(animFrameRef.current);
      }, []);

      // Pop Bubble Handler
      const handlePopBubble = useCallback((e, bubble) => {
        e.stopPropagation();
        playPopSound();

        const rect = e.currentTarget.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        // Generate Burst Particles
        const newParticles = [];
        const particleCount = 10;
        for (let i = 0; i < particleCount; i++) {
          const angle = (i / particleCount) * Math.PI * 2 + Math.random() * 0.5;
          const distance = 30 + Math.random() * 50;
          newParticles.push({
            id: `p-${Date.now()}-${Math.random()}`,
            x: centerX,
            y: centerY,
            dx: Math.cos(angle) * distance + 'px',
            dy: Math.sin(angle) * distance + 'px',
            size: 4 + Math.random() * 6
          });
        }

        setParticles((prev) => [...prev, ...newParticles]);

        // Clean up particles after animation
        setTimeout(() => {
          setParticles((prev) => prev.filter((p) => !newParticles.includes(p)));
        }, 600);

        // Respawn popped bubble at bottom
        setBubbles((prev) =>
          prev.map((b) => (b.id === bubble.id ? createBubble(b.id, window.innerHeight + 50) : b))
        );
      }, []);

      return React.createElement(
        'div',
        { id: 'react-bubbles-root' },
        // Render Floating Glass Bubbles
        bubbles.map((b) =>
          React.createElement('div', {
            key: b.id,
            className: 'floating-glass-bubble',
            onClick: (e) => handlePopBubble(e, b),
            style: {
              width: `${b.size}px`,
              height: `${b.size}px`,
              left: `${b.x}px`,
              top: `${b.y}px`,
              opacity: b.opacity
            }
          })
        ),
        // Render Burst Particles
        particles.map((p) =>
          React.createElement('div', {
            key: p.id,
            className: 'bubble-pop-particle',
            style: {
              width: `${p.size}px`,
              height: `${p.size}px`,
              left: `${p.x}px`,
              top: `${p.y}px`,
              '--dx': p.dx,
              '--dy': p.dy
            }
          })
        )
      );
    };

    // ==========================================================================
    // 2. ORBITING PROFILE BUBBLE RING REACT COMPONENT
    // ==========================================================================
    const ProfileBubbleRing = () => {
      const RING_COUNT = 10;
      const [miniBubbles, setMiniBubbles] = useState([]);

      useEffect(() => {
        const bubblesData = [];
        for (let i = 0; i < RING_COUNT; i++) {
          const angleDeg = (i / RING_COUNT) * 360;
          const angleRad = (angleDeg * Math.PI) / 180;
          const radius = 178; // px distance from center of photo
          const size = 18 + Math.floor(Math.random() * 20); // 18px to 38px
          bubblesData.push({
            id: `mini-${i}`,
            size: size,
            angleDeg: angleDeg,
            offsetX: Math.cos(angleRad) * radius,
            offsetY: Math.sin(angleRad) * radius,
            popped: false
          });
        }
        setMiniBubbles(bubblesData);
      }, []);

      const handlePopMini = (id) => {
        playPopSound();
        setMiniBubbles((prev) =>
          prev.map((mb) => (mb.id === id ? { ...mb, popped: true } : mb))
        );
        setTimeout(() => {
          setMiniBubbles((prev) =>
            prev.map((mb) => (mb.id === id ? { ...mb, popped: false } : mb))
          );
        }, 1500);
      };

      return React.createElement(
        'div',
        { className: 'profile-bubble-ring-container' },
        React.createElement(
          'div',
          { className: 'profile-orbit-ring' },
          miniBubbles.map(
            (mb) =>
              !mb.popped &&
              React.createElement('div', {
                key: mb.id,
                className: 'profile-mini-bubble',
                onClick: (e) => {
                  e.stopPropagation();
                  handlePopMini(mb.id);
                },
                style: {
                  width: `${mb.size}px`,
                  height: `${mb.size}px`,
                  transform: `translate(calc(-50% + ${mb.offsetX}px), calc(-50% + ${mb.offsetY}px))`
                }
              })
          )
        )
      );
    };

    // Mount React Components to DOM Roots
    const renderApp = () => {
      // 1. Mount Background Floating Bubbles
      let bgContainer = document.getElementById('react-bubbles-mount');
      if (!bgContainer) {
        bgContainer = document.createElement('div');
        bgContainer.id = 'react-bubbles-mount';
        document.body.appendChild(bgContainer);
      }
      const bgRoot = window.ReactDOM.createRoot(bgContainer);
      bgRoot.render(React.createElement(FloatingBubbles));

      // 2. Mount Profile Bubble Ring if profile container exists
      const profileWrapper = document.getElementById('react-profile-bubbles-mount');
      if (profileWrapper) {
        const profileRoot = window.ReactDOM.createRoot(profileWrapper);
        profileRoot.render(React.createElement(ProfileBubbleRing));
      }
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', renderApp);
    } else {
      renderApp();
    }
  }
})();
