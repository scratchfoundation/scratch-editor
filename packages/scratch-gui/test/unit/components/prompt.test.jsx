import React from 'react';
import PromptComponent from '../../../src/components/prompt/prompt.jsx';
import {screen} from '@testing-library/react';
import {renderWithIntl} from '../../helpers/intl-helpers.jsx';
import {Provider} from 'react-redux';
import configureStore from 'redux-mock-store';

describe('Prompt Component', () => {
    const store = configureStore()({
        locales: {
            isRtl: false,
            locale: 'en-US'
        }
    });

    test('names the text field after its visible label', () => {
        renderWithIntl(
            <Provider store={store}>
                <PromptComponent
                    canAddCloudVariable={false}
                    cloudSelected={false}
                    globalSelected
                    isStage={false}
                    label="New variable name:"
                    showCloudOption={false}
                    showListMessage={false}
                    showVariableOptions
                    title="New Variable"
                    onCancel={jest.fn()}
                    onChange={jest.fn()}
                    onFocus={jest.fn()}
                    onKeyPress={jest.fn()}
                    onOk={jest.fn()}
                    onScopeOptionSelection={jest.fn()}
                />
            </Provider>
        );

        expect(screen.getByRole('textbox', {name: 'New variable name:'})).toBeTruthy();
    });
});
