const source='https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js'
const T=await import(source)
export function mount(el) {
  const renderer = new T.WebGLRenderer({alpha:true,antialias:true})
  renderer.setSize(256,256,false)
  el.replaceChildren(renderer.domElement)
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(40,1,.1,20)
  camera.position.z = 4
  const gem = new T.Mesh(new T.IcosahedronGeometry(1),new T.MeshStandardMaterial({
    color:0xf5b751,metalness:.4,roughness:.3,flatShading:true
  }))
  const light = new T.DirectionalLight(0xfff3cf,4)
  light.position.set(2,3,2)
  scene.add(gem,light,new T.HemisphereLight(0xffecbe,0x62321a,1.6))
  const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches
  el.onpointermove=e=>{gem.rotation.y+=e.movementX*.025}
  renderer.setAnimationLoop(time=>{
    if (!el.isConnected) {
      renderer.setAnimationLoop(null)
      gem.geometry.dispose()
      gem.material.dispose()
      renderer.dispose()
      return
    }
    if(motion) gem.rotation.x=time*.00045
    renderer.render(scene,camera)
  })
}
