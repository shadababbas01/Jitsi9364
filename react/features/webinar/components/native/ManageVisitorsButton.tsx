import { connect } from 'react-redux';

import { IReduxState } from '../../../app/types';
import { translate } from '../../../base/i18n/functions';
import { IconUsers } from '../../../base/icons/svg';
import AbstractButton, { IProps as AbstractButtonProps } from '../../../base/toolbox/components/AbstractButton';
import { openManageVisitors } from '../../actions';
import { canLocalManageVisitors } from '../../functions';

/**
 * Opens the webinar audience ("Manage Visitors") screen. Shown only to those who manage the audience.
 */
class ManageVisitorsButton extends AbstractButton<AbstractButtonProps> {
    override accessibilityLabel = 'webinar.manageVisitors';
    override icon = IconUsers;
    override label = 'webinar.manageVisitors';

    /**
     * Opens the audience screen through the same action the raise-hand notification uses.
     *
     * @private
     * @returns {void}
     */
    override _handleClick() {
        this.props.dispatch(openManageVisitors());
    }
}

/**
 * Maps part of the redux state to the component's props.
 *
 * @param {IReduxState} state - The Redux state.
 * @returns {Object}
 */
function _mapStateToProps(state: IReduxState) {
    return {
        visible: canLocalManageVisitors(state)
    };
}

export default translate(connect(_mapStateToProps)(ManageVisitorsButton));
