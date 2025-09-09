import React, { useState } from 'react';
import ImageEditorCanvas from './ImageEditorCanvas';

// Interface for the tasks to be sent to App.tsx
interface GenerationTask {
    prompt: string;
    title?: string;
}

// Props for this component
interface CameraAngleChangerProps {
    onGenerate: (tasks: GenerationTask[]) => void;
    onImageSelect: (file: File, dataUrl: string) => void;
    initialImageUrl: string | null;
    onClearImage: () => void;
    isLoading: boolean;
}

// Predefined camera angles
const CAMERA_ANGLES = [
    { name: 'Eye-Level Shot', description: 'A neutral, standard perspective, as if viewing from a person\'s height.' },
    { name: 'Low Angle Shot', description: 'Looking up at the subject, making them appear powerful and imposing.' },
    { name: 'High Angle Shot', description: 'Looking down on the subject, making them appear smaller or more vulnerable.' },
    { name: 'Bird’s-Eye View', description: 'Directly overhead (top-down), showing the scene from above.' },
    { name: 'Worm’s-Eye View', description: 'From the ground looking straight up (extreme low angle) for dramatic effect.' },
    { name: 'Dutch Tilt', description: 'The camera is tilted diagonally, creating a sense of unease or dynamic tension.' },
    { name: 'Over-the-Shoulder Shot', description: 'Looking from behind a person at the subject, common in conversations.' },
    { name: 'Close-Up Face', description: 'Frames the subject\'s face, emphasizing emotion and detail.' },
    { name: 'Extreme Close-Up Detail', description: 'Focuses on a specific detail (eye, lips, hand) for intense emotion.' },
    { name: 'Medium Shot', description: 'Shows the subject from the waist-up, balancing subject and background.' },
    { name: 'Full Body Shot', description: 'Shows the entire subject from head to toe, with some background visible.' },
    { name: 'Long Shot', description: 'Shows the subject in their environment, with an emphasis on the setting.' },
    { name: 'Extreme Long Shot', description: 'The subject appears tiny in the frame, dominated by the environment.' },
    { name: '3/4 Angle Portrait', description: 'A view between a front and profile shot, adding depth and dimension.' },
    { name: 'Side Profile Shot', description: 'A side-on view of the subject, creating a sense of observation or intimacy.' },
    { name: 'Back Shot', description: 'The model is facing away from the camera, showing their back and the scene ahead.' },
    { name: 'Overhead Flat Lay', description: 'A top-down view of items (especially products) arranged on a flat surface.' },
    { name: 'Macro Close-Up', description: 'An extremely close shot to capture fine details and textures.' },
    { name: 'POV Shot', description: 'Shows the scene from the subject\'s point of view, as if through their eyes.' },
    { name: 'Tracking Shot', description: 'The camera moves alongside the subject, keeping them in frame as they move.' },
    { name: 'Panoramic Wide Shot', description: 'A very wide field of view, capturing an expansive scene or landscape.' },
    { name: 'Mirror Reflection Angle', description: 'The subject is viewed through their reflection in a mirror or shiny surface.' },
    { name: 'Through Window/Glass Shot', description: 'Framing the subject by shooting through a window, door, or glass pane.' },
    { name: 'Foreground Object Frame', description: 'Shooting past a blurred object in the foreground to create a natural frame.' },
    { name: 'Candid Street Angle', description: 'An unposed, natural shot taken in a public setting to capture a moment.' },
    { name: 'Below Chin Angle', description: 'An extreme low angle focused on the face, creating a dominant or powerful look.' },
    { name: 'Above Head Angle', description: 'Looking down from directly above the subject\'s head, creating an intimate top-view.' },
    { name: 'Hip-Level Angle', description: 'The camera is positioned at the subject\'s hip height for a casual, fashion-forward look.' },
    { name: 'Knee-Level Angle', description: 'The camera is positioned at the subject\'s knee height, common for full-body fashion.' },
    { name: 'Ground-Level Perspective', description: 'The camera is placed on the ground, offering a unique and dramatic perspective.' },
    { name: 'Tilt-Up Shot', description: 'The camera angle tilts upwards, revealing the subject from the ground up.' },
    { name: 'Tilt-Down Shot', description: 'The camera angle tilts downwards, revealing the subject from the sky down.' },
    { name: 'Wide Lens Distortion', description: 'Using an extreme wide lens to create noticeable, artistic distortion.' },
    { name: 'Fish-Eye Angle', description: 'A highly distorted, spherical view of the world, capturing a wide panorama.' },
    { name: 'Zoom-In Punch', description: 'A rapid zoom effect that brings the viewer suddenly closer to the subject.' },
    { name: 'Zoom-Out Reveal', description: 'A rapid zoom out that reveals the larger context or environment of the subject.' },
    { name: 'Behind-the-Scenes Angle', description: 'Shows the scene from the photographer\'s point of view (POV), including their hands or camera.' },
    { name: 'Overhead Spotlight Shot', description: 'The subject is lit from directly above by a single spotlight against a dark background.' },
    { name: 'Silhouette Angle', description: 'The subject is backlit, appearing as a dark shape against a bright background.' },
    { name: 'Rim Light Angle', description: 'The subject is lit from behind to create a bright outline or "rim" of light.' },
    { name: 'Accessory Detail Shot', description: 'A close-up focusing specifically on an accessory like a ring, bag, or shoes.' },
    { name: 'Shoulder Crop Portrait', description: 'A tight portrait crop that frames the head and shoulders.' },
    { name: 'Hair Flow Motion Angle', description: 'Captures the dynamic movement of hair, often with a fan or natural wind.' },
    { name: 'Mid-Air Freeze Frame', description: 'A high-shutter-speed shot that freezes the subject in the middle of a dynamic jump or motion.' },
    { name: 'Rotated Overhead Angle', description: 'A bird\'s-eye view that is creatively rotated for a disorienting or artistic effect.' },
    { name: 'Symmetrical Center Angle', description: 'The subject is placed perfectly in the center of a symmetrical composition.' },
    { name: 'Rule-of-Thirds Angle', description: 'The subject is placed off-center, along the lines of a rule-of-thirds grid for balance.' },
    { name: 'Half-Frame Angle', description: 'An artistic composition where part of the subject is intentionally cut off by the frame.' },
    { name: 'Bokeh Background Angle', description: 'A shot with a shallow depth of field, creating a beautifully blurred background with bokeh.' },
    { name: 'Double Exposure Angle', description: 'An artistic effect where two different images are overlaid to create a single, surreal image.' },
];

const POSES = [
    { name: 'Standing straight, hands on hips' }, { name: 'One hand in pocket, looking away' }, { name: 'Crossed arms, confident look' },
    { name: 'Sitting on chair, legs crossed' }, { name: 'Sitting on floor, knees up, relaxed' }, { name: 'Leaning against wall, casual' },
    { name: 'Walking mid-step, candid look' }, { name: 'Looking over shoulder, back view' }, { name: 'Twirling hair with fingers' },
    { name: 'One hand on neck, soft gaze' }, { name: 'Hands behind head, relaxed' }, { name: 'Looking down, shy pose' },
    { name: 'Looking up, dreamy pose' }, { name: 'Side profile close-up' }, { name: 'Chin on hand, thoughtful' },
    { name: 'Half-turn body twist' }, { name: 'Holding jacket over shoulder' }, { name: 'Leaning forward, elbows on knees' },
    { name: 'Cross-legged on floor' }, { name: 'Sitting sideways on chair' }, { name: 'Lying on bed, face on hands' },
    { name: 'Lying sideways, looking at camera' }, { name: 'Stretching arms upward' }, { name: 'Leaning on railing' },
    { name: 'Standing on toes, elongated body' }, { name: 'One leg bent, wall lean' }, { name: 'Holding coffee cup, candid' },
    { name: 'Laughing pose, candid joy' }, { name: 'Walking with hair flowing' }, { name: 'Adjusting sunglasses' },
    { name: 'Fixing hat brim' }, { name: 'Biting lip slightly' }, { name: 'Holding bag in front' },
    { name: 'Bag on shoulder, looking sideways' }, { name: 'Holding flowers to chest' }, { name: 'Smelling flowers, eyes closed' },
    { name: 'Holding phone mid-text' }, { name: 'Taking selfie pose' }, { name: 'Looking in mirror reflection' },
    { name: 'Back turned, looking over shoulder' }, { name: 'Holding skirt edge, playful' }, { name: 'Playing with necklace' },
    { name: 'Lifting sunglasses slightly' }, { name: 'Sitting on stairs casually' }, { name: 'Leaning back on stairs, legs stretched' },
    { name: 'On rooftop edge, urban vibe' }, { name: 'Jump mid-air, energetic' }, { name: 'Hair flip motion' },
    { name: 'Walking away from camera' }, { name: 'Sitting cross-legged outdoors' }, { name: 'Kneeling on ground, candid' },
    { name: 'Lying flat on back, arms spread' }, { name: 'Lying stomach down, chin on hands' }, { name: 'One knee up, thoughtful pose' },
    { name: 'Sitting sideways, looking back' }, { name: 'Stretching body like yoga' }, { name: 'Dance-like arms pose' },
    { name: 'Leaning against car' }, { name: 'Sitting inside car door open' }, { name: 'Standing on beach barefoot' },
    { name: 'Sitting on sand, knees up' }, { name: 'Walking into waves' }, { name: 'Holding hat with both hands' },
    { name: 'Twirling dress in wind' }, { name: 'Running on street, motion blur' }, { name: 'Holding umbrella overhead' },
    { name: 'Sitting café table, sipping drink' }, { name: 'Writing in notebook' }, { name: 'Holding camera, photographer vibe' },
    { name: 'Smiling with eyes closed' }, { name: 'Serious stare close-up' }, { name: 'Soft smile side glance' },
    { name: 'Crossed legs on chair, fashion pose' }, { name: 'One foot on chair, leaning' }, { name: 'Squatting low pose' },
    { name: 'Kneeling, hands on thighs' }, { name: 'Sitting edge of bed, dreamy' }, { name: 'Wrapped in blanket, cozy' },
    { name: 'Holding pillow, playful' }, { name: 'Leaning on doorway' }, { name: 'Standing in sunlight streaks' },
    { name: 'Silhouette against window' }, { name: 'Backlight hair glowing' }, { name: 'Leaning over balcony' },
    { name: 'Sitting on window sill' }, { name: 'Jump on bed, fun pose' }, { name: 'Hugging knees on couch' },
    { name: 'Playing with oversized sweater' }, { name: 'Standing with coat draped' }, { name: 'Throwing jacket in air' },
    { name: 'Walking with shopping bags' }, { name: 'Leaning on lamppost' }, { name: 'Sitting on curb, casual' },
    { name: 'Against graffiti wall' }, { name: 'Looking at watch, candid' }, { name: 'Playing with earring' },
    { name: 'Showing ring close-up' }, { name: 'Hand covering half face' }, { name: 'Both hands in pockets' },
    { name: 'Looking back while walking' },
];


const CameraAngleChanger: React.FC<CameraAngleChangerProps> = ({ onGenerate, onImageSelect, initialImageUrl, onClearImage, isLoading }) => {
    const [selectedAngles, setSelectedAngles] = useState<(typeof CAMERA_ANGLES)[0][]>([]);
    const [selectedPoses, setSelectedPoses] = useState<(typeof POSES)[0][]>([]);

    const handleAngleSelect = (angle: (typeof CAMERA_ANGLES)[0]) => {
        setSelectedAngles(prev =>
            prev.some(a => a.name === angle.name)
                ? prev.filter(a => a.name !== angle.name)
                : [...prev, angle]
        );
    };

    const handlePoseSelect = (pose: (typeof POSES)[0]) => {
        setSelectedPoses(prev =>
            prev.some(p => p.name === pose.name)
                ? prev.filter(p => p.name !== pose.name)
                : [...prev, pose]
        );
    };

    const handleGenerateClick = () => {
        if (!initialImageUrl || (selectedAngles.length === 0 && selectedPoses.length === 0)) return;

        const tasks: GenerationTask[] = [];
        const numAngles = selectedAngles.length;
        const numPoses = selectedPoses.length;
        const loopCount = Math.max(numAngles, numPoses);

        if (loopCount === 0) return;

        for (let i = 0; i < loopCount; i++) {
            const angle = numAngles > 0 ? selectedAngles[i % numAngles] : null;
            const pose = numPoses > 0 ? selectedPoses[i % numPoses] : null;

            const promptParts: string[] = [];
            const titleParts: string[] = [];

            if (angle) {
                promptParts.push(`Redraw this image from a new perspective, as if it were taken with a ${angle.name}. The description of this angle is: "${angle.description}".`);
                titleParts.push(angle.name);
            }
            if (pose) {
                // If only a pose is selected, the prompt needs to be clearer.
                if (!angle) {
                    promptParts.push(`Redraw the subject in this image to match the following pose: "${pose.name}".`);
                } else {
                    promptParts.push(`Also, change the subject's pose to: "${pose.name}".`);
                }
                titleParts.push(pose.name);
            }
            
            promptParts.push("Recreate the scene and subject to match the new camera angle and/or pose while maintaining the original style, subject identity, and photorealism.");
            
            tasks.push({
                prompt: promptParts.join(' '),
                title: titleParts.join(' + ') || 'Generated Image',
            });
        }
        
        const finalTasks = tasks.slice(0, 9); // Cap at 9 to prevent too many API calls
        onGenerate(finalTasks);
    };
    
    const isGenerateDisabled = isLoading || !initialImageUrl || (selectedAngles.length === 0 && selectedPoses.length === 0);

    return (
        <div className="flex flex-col gap-4">
            <ImageEditorCanvas
              onImageSelect={onImageSelect}
              initialImageUrl={initialImageUrl}
              onMaskChange={() => {}}
              onClearImage={onClearImage}
              isMaskToolActive={false}
            />
            <h3 className="text-base font-semibold text-gray-300">Select Camera Angles</h3>
            <p className="text-xs text-gray-400 -mt-3">Choose one or more angles to generate variations.</p>
            <div className="max-h-60 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-2 p-2 bg-gray-950/50 rounded-lg border border-white/10">
                {CAMERA_ANGLES.map(angle => {
                    const isSelected = selectedAngles.some(a => a.name === angle.name);
                    return (
                        <button
                            key={angle.name}
                            onClick={() => handleAngleSelect(angle)}
                            className={`p-2 text-xs font-medium text-center rounded-md border transition-all duration-200 ${isSelected ? 'bg-orange-500/20 border-orange-500 text-orange-400 scale-105' : 'bg-gray-800/50 border-gray-700 hover:border-gray-500 text-gray-300'}`}
                        >
                            {angle.name}
                        </button>
                    );
                })}
            </div>

            <h3 className="text-base font-semibold text-gray-300">Select Poses (Optional)</h3>
            <p className="text-xs text-gray-400 -mt-3">Combine with an angle or use alone to change the pose.</p>
            <div className="max-h-60 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-2 p-2 bg-gray-950/50 rounded-lg border border-white/10">
                {POSES.map(pose => {
                    const isSelected = selectedPoses.some(p => p.name === pose.name);
                    return (
                        <button
                            key={pose.name}
                            onClick={() => handlePoseSelect(pose)}
                            className={`p-2 text-xs font-medium text-center rounded-md border transition-all duration-200 ${isSelected ? 'bg-orange-500/20 border-orange-500 text-orange-400 scale-105' : 'bg-gray-800/50 border-gray-700 hover:border-gray-500 text-gray-300'}`}
                        >
                            {pose.name}
                        </button>
                    );
                })}
            </div>
            
             <button
                onClick={handleGenerateClick}
                disabled={isGenerateDisabled}
                className="w-full mt-2 py-3 px-4 bg-gradient-to-r from-orange-500 to-yellow-400 text-black font-semibold rounded-lg shadow-lg shadow-orange-500/20 hover:from-orange-600 hover:to-yellow-500 hover:shadow-xl hover:shadow-yellow-500/30 transform hover:-translate-y-1 disabled:bg-gray-800 disabled:from-gray-800 disabled:to-gray-800 disabled:text-gray-500 disabled:shadow-none disabled:cursor-not-allowed transition-all duration-300 flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Generating...</span>
                  </>
                ) : (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                        <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.022 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
                    </svg>
                    <span>Generate Variations</span>
                  </>
                )}
              </button>
        </div>
    );
};

export default CameraAngleChanger;