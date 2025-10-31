#ifndef METAL_RENDERER_H
#define METAL_RENDERER_H

#import <Metal/Metal.hpp>
#import <QuartzCore/QuartzCore.hpp>
#import <Foundation/Foundation.h>
#include <simd/simd.h>

class MetalRenderer {
public:
    MetalRenderer();
    ~MetalRenderer();

    bool initialize();
    void render(NS::View* view);
    MTL::Device* getDevice() const;

private:
    MTL::Device* device;
    MTL::CommandQueue* commandQueue;
    MTL::RenderPipelineState* pipelineState;
    MTL::Buffer* vertexBuffer;
    MTL::Library* shaderLibrary;
    MTL::Function* vertexFunction;
    MTL::Function* fragmentFunction;

    void createShaders();
    void createBuffers();
};

#endif // METAL_RENDERER_H
