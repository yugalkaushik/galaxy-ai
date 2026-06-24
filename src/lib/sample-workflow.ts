import type { Node, Edge } from '@xyflow/react'
import type { NodeData } from '@/lib/types'

export const sampleNodes: Node<NodeData>[] = [
  {
    id: 'req-1',
    type: 'request-inputs',
    position: { x: 100, y: 100 },
    data: {
      label: 'Request Inputs',
      nodeType: 'request-inputs',
      fields: [
        {
          id: 'field-text-1',
          name: 'text_field',
          type: 'text_field' as const,
          value: 'Product: Wireless Bluetooth Headphones. Features: Noise cancellation, 30-hour battery, foldable design.',
        },
        {
          id: 'field-img-1',
          name: 'image_field',
          type: 'image_field' as const,
          value: '',
        },
      ],
    },
  },
  {
    id: 'crop-1',
    type: 'crop-image',
    position: { x: 500, y: 100 },
    data: {
      label: 'Crop Image #1',
      nodeType: 'crop-image',
      cropConfig: { x: 20, y: 20, width: 60, height: 60 },
    },
  },
  {
    id: 'crop-2',
    type: 'crop-image',
    position: { x: 500, y: 350 },
    data: {
      label: 'Crop Image #2',
      nodeType: 'crop-image',
      cropConfig: { x: 0, y: 0, width: 100, height: 50 },
    },
  },
  {
    id: 'gemini-1',
    type: 'gemini',
    position: { x: 500, y: 600 },
    data: {
      label: 'Gemini 3.1 Pro #1',
      nodeType: 'gemini',
      geminiConfig: {
        model: 'gemini-2.5-pro',
        systemPrompt: 'You are a marketing copywriter. Write a one-paragraph product description.',
        prompt: '',
        temperature: 0.7,
        maxTokens: 4096,
      },
    },
  },
  {
    id: 'gemini-2',
    type: 'gemini',
    position: { x: 900, y: 600 },
    data: {
      label: 'Gemini 3.1 Pro #2',
      nodeType: 'gemini',
      geminiConfig: {
        model: 'gemini-2.5-pro',
        systemPrompt:
          'Condense the following product description into a tweet-length hook (under 240 characters).',
        prompt: '',
        temperature: 0.7,
        maxTokens: 4096,
      },
    },
  },
  {
    id: 'gemini-3',
    type: 'gemini',
    position: { x: 1300, y: 300 },
    data: {
      label: 'Final Gemini 3.1 Pro',
      nodeType: 'gemini',
      geminiConfig: {
        model: 'gemini-2.5-pro',
        systemPrompt:
          'You are a social media manager. Combine the tweet hook and the two product crops into a final marketing post.',
        prompt: '',
        temperature: 0.7,
        maxTokens: 4096,
      },
    },
  },
  {
    id: 'resp-1',
    type: 'response',
    position: { x: 1700, y: 300 },
    data: {
      label: 'Response',
      nodeType: 'response',
    },
  },
]

export const sampleEdges: Edge[] = [
  {
    id: 'edge-req-1->gemini-1',
    source: 'req-1',
    sourceHandle: 'field-text-1',
    target: 'gemini-1',
    targetHandle: 'prompt',
    animated: true,
    style: { stroke: '#f59e0b', strokeWidth: 2 },
  },
  {
    id: 'edge-gemini-1->gemini-2',
    source: 'gemini-1',
    sourceHandle: 'response',
    target: 'gemini-2',
    targetHandle: 'prompt',
    animated: true,
    style: { stroke: '#f59e0b', strokeWidth: 2 },
  },
  {
    id: 'edge-gemini-2->gemini-3',
    source: 'gemini-2',
    sourceHandle: 'response',
    target: 'gemini-3',
    targetHandle: 'prompt',
    animated: true,
    style: { stroke: '#f59e0b', strokeWidth: 2 },
  },
  {
    id: 'edge-crop-1->gemini-3',
    source: 'crop-1',
    sourceHandle: 'output-image',
    target: 'gemini-3',
    targetHandle: 'image-vision',
    animated: true,
    style: { stroke: '#f59e0b', strokeWidth: 2 },
  },
  {
    id: 'edge-crop-2->gemini-3',
    source: 'crop-2',
    sourceHandle: 'output-image',
    target: 'gemini-3',
    targetHandle: 'image-vision',
    animated: true,
    style: { stroke: '#f59e0b', strokeWidth: 2 },
  },
  {
    id: 'edge-crop-2->resp-1',
    source: 'crop-2',
    sourceHandle: 'output-image',
    target: 'resp-1',
    targetHandle: 'result',
    animated: true,
    style: { stroke: '#f59e0b', strokeWidth: 2 },
  },
  {
    id: 'edge-gemini-3->resp-1',
    source: 'gemini-3',
    sourceHandle: 'response',
    target: 'resp-1',
    targetHandle: 'result',
    animated: true,
    style: { stroke: '#f59e0b', strokeWidth: 2 },
  },
]

export const sampleWorkflowName = 'AI Racing Car Generator'
