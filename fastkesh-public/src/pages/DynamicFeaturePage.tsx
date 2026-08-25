import React from 'react';
import { useParams, Navigate } from 'react-router-dom';
import FeaturePageTemplate from '../components/FeaturePageTemplate';
import { featureContent } from '../data/featureContent';

const DynamicFeaturePage = () => {
  const { featureId } = useParams<{ featureId: string }>();

  // If the featureId doesn't exist in our content map, redirect to home or a 404
  if (!featureId || !(featureId in featureContent)) {
    return <Navigate to="/" replace />;
  }

  // Type assertion since we checked it exists
  const data = featureContent[featureId as keyof typeof featureContent];

  return <FeaturePageTemplate data={data} />;
};

export default DynamicFeaturePage;
