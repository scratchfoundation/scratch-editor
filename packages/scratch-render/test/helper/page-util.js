/* global VirtualMachine, ScratchStorage, ScratchSVGRenderer */
/* eslint-env browser */

// Wait for all SVG skins to be loaded.
// TODO: this is extremely janky and should be removed once vm.loadProject waits for SVG skins to load
// https://github.com/scratchfoundation/scratch-render/issues/563
window.waitForSVGSkinLoad = renderer => new Promise(resolve => {

    let interval;

    const waitInner = () => {
        let numSVGSkins = 0;
        let numLoadedSVGSkins = 0;
        for (const skin of renderer._allSkins) {
            // Class names are minified in the built renderer, so recognize SVG skins by shape.
            if (!skin?._svgImage) continue;
            numSVGSkins++;
            // `_svgImage.complete` can be true before the image's onload has run, and until then the skin has no
            // texture or silhouette. An SVG with no width or height never sets `_svgImageLoaded`, so count those
            // once the image is complete.
            const isEmpty = skin._size[0] === 0 || skin._size[1] === 0;
            if (skin._svgImageLoaded || (isEmpty && skin._svgImage.src && skin._svgImage.complete)) numLoadedSVGSkins++;
        }

        if (numSVGSkins === numLoadedSVGSkins) {
            clearInterval(interval);
            resolve();
        }
    };

    interval = setInterval(waitInner, 1);
});

window.loadFileInputIntoVM = (fileInput, vm, render) => {
    const reader = new FileReader();
    return new Promise(resolve => {
        reader.onload = () => {
            vm.start();
            vm.loadProject(reader.result)
                .then(() => window.waitForSVGSkinLoad(render))
                .then(() => {
                    resolve();
                });
        };
        reader.readAsArrayBuffer(fileInput.files[0]);
    });
};

window.initVM = render => {
    const vm = new VirtualMachine();
    const storage = new ScratchStorage.ScratchStorage();

    vm.attachStorage(storage);
    vm.attachRenderer(render);
    vm.attachV2SVGAdapter(ScratchSVGRenderer.V2SVGAdapter);
    vm.attachV2BitmapAdapter(new ScratchSVGRenderer.BitmapAdapter());

    return vm;
};
