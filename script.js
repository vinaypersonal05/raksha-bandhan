/* ============================================================
   RAKSHA BANDHAN — Interactive Script (Mobile-First)
   Particle system, scroll animations, lightbox, music, easter egg
   ============================================================ */

(function () {
    'use strict';

    const $ = (sel) => document.querySelector(sel);
    const $$ = (sel) => document.querySelectorAll(sel);

    const preloader = $('#preloader');
    const landing = $('#landing');
    const mainContent = $('#main-content');
    const openStoryBtn = $('#open-story-btn');
    const musicBtn = $('#music-btn');
    const particleCanvas = $('#particle-canvas');
    const confettiCanvas = $('#confetti-canvas');
    const scrollProgress = $('#scroll-progress');
    const easterEggTrigger = $('#easter-egg-trigger');
    const easterEggModal = $('#easter-egg-modal');
    const easterEggClose = $('#easter-egg-close');
    const lightbox = $('#lightbox');
    const lightboxImg = $('#lightbox-img');
    const lightboxCaption = $('#lightbox-caption');
    const lightboxClose = $('#lightbox-close');

    let musicPlaying = false;
    let ambientMusic = null;
    let particlesActive = false;
    let confettiFired = false;
    const isMobile = window.innerWidth < 768;

    // ============ PRELOADER ============
    function hidePreloader() {
        preloader.classList.add('fade-out');
        setTimeout(() => { preloader.style.display = 'none'; }, 800);
    }

    window.addEventListener('load', () => { setTimeout(hidePreloader, 2000); });
    setTimeout(hidePreloader, 4500); // Fallback

    // ============ LANDING → STORY ============
    openStoryBtn.addEventListener('click', () => {
        landing.classList.add('exit');
        startParticles();
        musicBtn.classList.add('visible');
        easterEggTrigger.classList.add('visible');

        setTimeout(() => {
            landing.style.display = 'none';
            mainContent.classList.remove('hidden');
            mainContent.classList.add('visible');
            scrollProgress.classList.add('visible');
            initScrollObserver();
            initScrollProgress();
            window.scrollTo({ top: 0, behavior: 'instant' });
        }, 850);
    });

    // ============ SCROLL OBSERVER ============
    function initScrollObserver() {
        const revealElements = $$('.reveal');
        const sections = $$('.content-section');

        const revealObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    const el = entry.target;
                    const parent = el.closest('.content-section');
                    const siblings = parent ? Array.from(parent.querySelectorAll('.reveal')) : [];
                    const index = siblings.indexOf(el);
                    const delay = Math.min(index * 120, 720);

                    setTimeout(() => { el.classList.add('visible'); }, delay);
                    revealObserver.unobserve(el);
                }
            });
        }, {
            threshold: 0.1,
            rootMargin: '0px 0px -40px 0px'
        });

        revealElements.forEach((el) => revealObserver.observe(el));

        const sectionObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('in-view');
                    if (entry.target.id === 'section-counter') animateCounters();
                    if (entry.target.id === 'section-final') triggerConfetti();
                }
            });
        }, { threshold: 0.2 });

        sections.forEach((sec) => sectionObserver.observe(sec));
    }

    // ============ SCROLL PROGRESS ============
    function initScrollProgress() {
        window.addEventListener('scroll', () => {
            const scrollTop = window.scrollY;
            const docHeight = document.documentElement.scrollHeight - window.innerHeight;
            const progress = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
            scrollProgress.style.width = progress + '%';
        }, { passive: true });
    }

    // ============ PARTICLE SYSTEM ============
    class Petal {
        constructor(w, h) {
            this.w = w;
            this.h = h;
            this.reset(true);
        }

        reset(initial = false) {
            this.x = Math.random() * this.w;
            this.y = initial ? Math.random() * this.h : -15;
            this.size = Math.random() * 5 + 2;
            this.speedY = Math.random() * 0.6 + 0.15;
            this.speedX = Math.random() * 0.3 - 0.15;
            this.rotation = Math.random() * Math.PI * 2;
            this.rotationSpeed = (Math.random() - 0.5) * 0.012;
            this.opacity = Math.random() * 0.3 + 0.04;
            this.wobblePhase = Math.random() * Math.PI * 2;
            this.wobbleSpeed = Math.random() * 0.006 + 0.002;
            this.wobbleAmp = Math.random() * 0.6 + 0.15;
            this.type = Math.random() > 0.75 ? 'sparkle' : 'petal';

            const colors = [
                [196, 30, 58],
                [212, 165, 116],
                [255, 200, 200],
                [232, 71, 92],
                [255, 215, 0],
            ];
            this.color = colors[Math.floor(Math.random() * colors.length)];
        }

        update() {
            this.wobblePhase += this.wobbleSpeed;
            this.x += this.speedX + Math.sin(this.wobblePhase) * this.wobbleAmp;
            this.y += this.speedY;
            this.rotation += this.rotationSpeed;
            if (this.y > this.h + 20 || this.x < -20 || this.x > this.w + 20) {
                this.reset();
            }
        }

        draw(ctx) {
            ctx.save();
            ctx.translate(this.x, this.y);
            ctx.rotate(this.rotation);
            ctx.globalAlpha = this.opacity;

            if (this.type === 'sparkle') {
                const g = ctx.createRadialGradient(0, 0, 0, 0, 0, this.size);
                g.addColorStop(0, `rgba(${this.color[0]},${this.color[1]},${this.color[2]},${this.opacity})`);
                g.addColorStop(1, `rgba(${this.color[0]},${this.color[1]},${this.color[2]},0)`);
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(0, 0, this.size, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.fillStyle = `rgba(${this.color[0]},${this.color[1]},${this.color[2]},${this.opacity})`;
                ctx.beginPath();
                ctx.ellipse(0, 0, this.size, this.size * 0.5, 0, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }
    }

    let petals = [];
    let particleAnimId = null;

    function startParticles() {
        if (particlesActive) return;
        particlesActive = true;

        const ctx = particleCanvas.getContext('2d');
        resizeCanvas(particleCanvas);
        particleCanvas.classList.add('active');

        // Fewer particles on mobile for performance
        const count = isMobile ? 20 : 45;
        petals = [];
        for (let i = 0; i < count; i++) {
            petals.push(new Petal(particleCanvas.width, particleCanvas.height));
        }

        function animate() {
            ctx.clearRect(0, 0, particleCanvas.width, particleCanvas.height);
            petals.forEach((p) => { p.update(); p.draw(ctx); });
            particleAnimId = requestAnimationFrame(animate);
        }
        animate();
    }

    function resizeCanvas(canvas) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }

    window.addEventListener('resize', () => {
        resizeCanvas(particleCanvas);
        resizeCanvas(confettiCanvas);
        petals.forEach((p) => { p.w = particleCanvas.width; p.h = particleCanvas.height; });
    });

    // ============ COUNTER ANIMATION ============
    let countersAnimated = false;

    function animateCounters() {
        if (countersAnimated) return;
        countersAnimated = true;

        $$('.counter-number').forEach((counter) => {
            const target = counter.dataset.target;
            const symbol = counter.dataset.symbol;

            if (symbol) {
                setTimeout(() => {
                    counter.textContent = symbol;
                    counter.style.transition = 'transform 0.5s cubic-bezier(0.68, -0.55, 0.265, 1.55)';
                    counter.style.transform = 'scale(1.15)';
                    setTimeout(() => { counter.style.transform = 'scale(1)'; }, 500);
                }, 300 + Math.random() * 500);
            } else if (target) {
                const targetNum = parseInt(target);
                const startTime = performance.now();
                const duration = 1200;

                function update(now) {
                    const elapsed = now - startTime;
                    const progress = Math.min(elapsed / duration, 1);
                    const eased = 1 - Math.pow(1 - progress, 3);
                    counter.textContent = Math.round(eased * targetNum);
                    if (progress < 1) requestAnimationFrame(update);
                }
                requestAnimationFrame(update);
            }
        });
    }

    // ============ CONFETTI ============
    function triggerConfetti() {
        if (confettiFired) return;
        confettiFired = true;

        resizeCanvas(confettiCanvas);
        const ctx = confettiCanvas.getContext('2d');
        const particles = [];
        const count = isMobile ? 60 : 120;
        const colors = ['#C41E3A', '#D4A574', '#FFD700', '#FF6B6B', '#E8475C', '#FFF8F0', '#8B2252'];

        for (let i = 0; i < count; i++) {
            particles.push({
                x: confettiCanvas.width / 2 + (Math.random() - 0.5) * 150,
                y: confettiCanvas.height * 0.35,
                vx: (Math.random() - 0.5) * 14,
                vy: (Math.random() - 0.85) * 16,
                size: Math.random() * 7 + 2,
                color: colors[Math.floor(Math.random() * colors.length)],
                rotation: Math.random() * Math.PI * 2,
                rotationSpeed: (Math.random() - 0.5) * 0.2,
                gravity: 0.1 + Math.random() * 0.08,
                opacity: 1,
                decay: 0.003 + Math.random() * 0.004,
                shape: Math.random() > 0.5 ? 'rect' : 'circle'
            });
        }

        function animate() {
            ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
            let alive = false;

            particles.forEach((p) => {
                p.vy += p.gravity;
                p.vx *= 0.99;
                p.x += p.vx;
                p.y += p.vy;
                p.rotation += p.rotationSpeed;
                p.opacity -= p.decay;

                if (p.opacity > 0) {
                    alive = true;
                    ctx.save();
                    ctx.translate(p.x, p.y);
                    ctx.rotate(p.rotation);
                    ctx.fillStyle = p.color;
                    ctx.globalAlpha = Math.max(0, p.opacity);
                    if (p.shape === 'rect') {
                        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
                    } else {
                        ctx.beginPath();
                        ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
                        ctx.fill();
                    }
                    ctx.restore();
                }
            });

            if (alive) requestAnimationFrame(animate);
            else ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
        }

        setTimeout(animate, 600);
    }

    // ============ AMBIENT MUSIC (Web Audio API) ============
    function createAmbientMusic() {
        try {
            const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            const masterGain = audioCtx.createGain();
            masterGain.gain.value = 0;
            masterGain.connect(audioCtx.destination);

            const filter = audioCtx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.value = 480;
            filter.Q.value = 0.7;
            filter.connect(masterGain);

            const notes = [
                { freq: 220, vol: 0.03 },
                { freq: 261.63, vol: 0.022 },
                { freq: 329.63, vol: 0.018 },
                { freq: 440, vol: 0.012 },
                { freq: 174.61, vol: 0.018 },
            ];

            notes.forEach((note) => {
                const osc = audioCtx.createOscillator();
                osc.type = 'sine';
                osc.frequency.value = note.freq;
                const gain = audioCtx.createGain();
                gain.gain.value = note.vol;
                osc.connect(gain);
                gain.connect(filter);
                osc.start();
            });

            const lfo = audioCtx.createOscillator();
            lfo.type = 'sine';
            lfo.frequency.value = 0.12;
            const lfoGain = audioCtx.createGain();
            lfoGain.gain.value = 70;
            lfo.connect(lfoGain);
            lfoGain.connect(filter.frequency);
            lfo.start();

            return {
                ctx: audioCtx,
                masterGain,
                fadeIn() {
                    if (audioCtx.state === 'suspended') audioCtx.resume();
                    masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
                    masterGain.gain.setValueAtTime(masterGain.gain.value, audioCtx.currentTime);
                    masterGain.gain.linearRampToValueAtTime(0.2, audioCtx.currentTime + 2);
                },
                fadeOut() {
                    masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
                    masterGain.gain.setValueAtTime(masterGain.gain.value, audioCtx.currentTime);
                    masterGain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 1.2);
                }
            };
        } catch (e) {
            console.warn('Web Audio not supported:', e);
            return null;
        }
    }

    musicBtn.addEventListener('click', () => {
        if (!ambientMusic) ambientMusic = createAmbientMusic();
        if (!ambientMusic) return;

        if (musicPlaying) {
            ambientMusic.fadeOut();
            musicBtn.classList.remove('playing');
            musicPlaying = false;
        } else {
            ambientMusic.fadeIn();
            musicBtn.classList.add('playing');
            musicPlaying = true;
        }
    });

    // ============ PHOTO LIGHTBOX ============
    function openLightbox(imgSrc, caption) {
        lightboxImg.src = imgSrc;
        lightboxCaption.textContent = caption || '';
        lightbox.classList.remove('lightbox-hidden');
        document.body.style.overflow = 'hidden';
    }

    function closeLightbox() {
        lightbox.classList.add('lightbox-hidden');
        document.body.style.overflow = '';
    }

    // Click on any polaroid image to open lightbox
    document.addEventListener('click', (e) => {
        const polaroid = e.target.closest('.polaroid');
        if (!polaroid) return;
        const img = polaroid.querySelector('.polaroid-img');
        if (!img || img.style.display === 'none') return; // No photo loaded
        const caption = polaroid.querySelector('.polaroid-caption');
        openLightbox(img.src, caption ? caption.textContent : '');
    });

    lightboxClose.addEventListener('click', closeLightbox);
    lightbox.querySelector('.lightbox-overlay').addEventListener('click', closeLightbox);

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (!lightbox.classList.contains('lightbox-hidden')) closeLightbox();
            if (!easterEggModal.classList.contains('ee-hidden')) easterEggModal.classList.add('ee-hidden');
        }
    });

    // ============ MEMORY CARD TILT (Desktop Only) ============
    if (!isMobile) {
        const tiltObserver = new MutationObserver(() => {
            if (mainContent.classList.contains('visible')) {
                $$('.memory-card-inner').forEach((card) => {
                    card.addEventListener('mousemove', (e) => {
                        const rect = card.getBoundingClientRect();
                        const x = e.clientX - rect.left;
                        const y = e.clientY - rect.top;
                        const rotateX = ((y - rect.height / 2) / (rect.height / 2)) * -3;
                        const rotateY = ((x - rect.width / 2) / (rect.width / 2)) * 3;
                        card.style.transform = `translateY(-6px) perspective(600px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
                    });
                    card.addEventListener('mouseleave', () => {
                        card.style.transform = '';
                    });
                });
                tiltObserver.disconnect();
            }
        });
        tiltObserver.observe(mainContent, { attributes: true, attributeFilter: ['class'] });
    }

    // ============ EASTER EGG ============
    // Guard event wiring to avoid exceptions if elements are missing
    if (easterEggTrigger && easterEggModal) {
        easterEggTrigger.addEventListener('click', () => {
            easterEggModal.classList.remove('ee-hidden');
        });

        if (easterEggClose) {
            easterEggClose.addEventListener('click', () => {
                easterEggModal.classList.add('ee-hidden');
            });
        }

        const eeOverlay = easterEggModal.querySelector('.easter-egg-overlay');
        if (eeOverlay) {
            eeOverlay.addEventListener('click', () => {
                easterEggModal.classList.add('ee-hidden');
            });
        }
    }

    // ============ GALLERY SCROLL INDICATOR ============
    // Hide scroll hint after user starts scrolling the gallery
    const galleryTrack = $('.gallery-track');
    if (galleryTrack) {
        galleryTrack.addEventListener('scroll', () => {
            const hint = $('.gallery-scroll-hint');
            if (hint) hint.style.opacity = '0';
        }, { once: true, passive: true });
    }

})();
