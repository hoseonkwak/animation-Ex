/*
MIT License

Copyright (c) 2026 Kwak Motion Lab

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
*/
// Own low-poly bird body, beak/tail axis and two articulated wings.
// Missing original Bird geometry is not represented as recovered.
class Bird extends THREE.BufferGeometry {
  constructor() {
    super()
    const coordinates = [
      [9, 0, 0],
      [-8, 0, 0],
      [0, -2, 1],
      [0, 2, -1],
      [0, 0, 12],
      [0, 0, -12],
    ]
    const positions = new THREE.Float32BufferAttribute(coordinates.flat(), 3)
    this.setAttribute('position', positions)
    this.setIndex([0, 1, 2, 0, 3, 1, 1, 4, 0, 1, 0, 5])
    this.vertices = coordinates.map((v, i) => {
      const p = {}
      for (const [axis, n] of [
        ['x', 0],
        ['y', 1],
        ['z', 2],
      ])
        Object.defineProperty(p, axis, {
          get: () => positions.array[i * 3 + n],
          set: (value) => {
            positions.array[i * 3 + n] = value
            positions.needsUpdate = true
          },
        })
      return p
    })
    this.computeBoundingSphere()
    this.boundingSphere.radius = 20
  }
}
