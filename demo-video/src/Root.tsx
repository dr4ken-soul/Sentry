import React from 'react';
import {Composition} from 'remotion';
import {SentryFilm} from './SentryFilm';
export const Root: React.FC=()=> <Composition id="Sentry" component={SentryFilm} durationInFrames={5400} fps={60} width={1920} height={1080} />;
