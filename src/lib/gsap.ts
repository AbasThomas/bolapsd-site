import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'

gsap.registerPlugin(ScrollTrigger, useGSAP)
gsap.defaults({ ease: 'snap', duration: 0.6 })
// "snap": tape pulled tight. Fast away, hard stop, no bounce. The house ease for everything.
gsap.registerEase('snap', (p: number) => 1 - Math.pow(1 - p, 4.2))
ScrollTrigger.config({ ignoreMobileResize: true })

export { gsap, ScrollTrigger, useGSAP }
