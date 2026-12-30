# Animation gallery

Presets 4 to 15 follow [the designer prompts](designer-prompts.txt), in order.
Add `--idle` for the gentle looping motion the prompts describe.

| # | Preset | Interaction | How it differs from the prompt |
|---|---|---|---|
| 1 | flow | | original dot-matrix morph |
| 2 | lissajous | | original maths morph |
| 3 | rain | | original character morph |
| 4 | vortex | hover swirl | |
| 5 | flowfield | move to part it | analytic curl field instead of Perlin noise |
| 6 | glitch | click for a burst | periodic bursts only with `--idle` |
| 7 | ripple | click for rings | radial reveal added |
| 8 | contour | click to isolate | needs OpenCV; fill comes from the particles |
| 9 | constellation | magnetic pointer | ends on the linked nodes, not a solid picture |
| 10 | depth | pointer tilt | depth from brightness on a 2D canvas, no 3D mesh |
| 11 | sandpour | double-click | |
| 12 | ribbon | | 2D perspective approximation of the 3D fold |
| 13 | halftone | focusing pointer | |
| 14 | echo | drag | |
| 15 | bloom | | |

Everything uses Canvas 2D with at most 10,000 particles. WebGL and Three.js are not used.

## flow

![flow](images/flow.gif)

## lissajous

![lissajous](images/lissajous.gif)

## rain

![rain](images/rain.gif)

## vortex

![vortex](images/vortex.gif)

## flowfield

![flowfield](images/flowfield.gif)

## glitch

![glitch](images/glitch.gif)

## ripple

![ripple](images/ripple.gif)

## contour

![contour](images/contour.gif)

## constellation

![constellation](images/constellation.gif)

## depth

![depth](images/depth.gif)

## sandpour

![sandpour](images/sandpour.gif)

## ribbon

![ribbon](images/ribbon.gif)

## halftone

![halftone](images/halftone.gif)

## echo

![echo](images/echo.gif)

## bloom

![bloom](images/bloom.gif)

