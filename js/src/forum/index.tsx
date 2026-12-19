import app from 'flarum/forum/app';
import { extend } from 'flarum/common/extend';
import IndexSidebar from 'flarum/forum/components/IndexSidebar';
import LinkButton from 'flarum/common/components/LinkButton';
import CommentPost from 'flarum/forum/components/CommentPost';
import Switch from 'flarum/common/components/Switch';
import scan from './embed/scan';
import registerWidgets from './widgets';
import addComposerChip from './kit/composerChip';

export { default as extend } from './extend';

/*
 * Everything here runs on every page for every visitor, so it is only the
 * wiring; the routes are in extend.ts. The pages, the player, the editor and
 * the in-post card are their own chunks, fetched the first time something
 * needs them.
 */
app.initializers.add('ernestdefoe-brainstorm', () => {
  extend(IndexSidebar.prototype, 'navItems', function (items) {
    if (!app.forum.attribute('canViewQuizzes')) return;
    // The admin setting hides the link from visitors and members; whoever may
    // write or manage quizzes keeps it, as their way into the list and editor.
    if (app.forum.attribute('brainstormShowNav') === false && !app.forum.attribute('canCreateQuizzes')) return;

    items.add(
      'quizzes',
      <LinkButton href={app.route('brainstorm.index')} icon="fas fa-graduation-cap">
        {app.translator.trans('ernestdefoe-brainstorm.forum.nav')}
      </LinkButton>,
      4
    );
  });

  // A quiz link on a line of its own in a post becomes the playable quiz.
  // onupdate too: an edited post replaces its content, links and all.
  extend(CommentPost.prototype, ['oncreate', 'onupdate'], function (this: CommentPost) {
    if (app.forum.attribute('canViewQuizzes')) scan(this.element);
  });

  // "Add quiz" in the discussion and reply composers: the UI kit's chip orders it after a reply's
  // discussion title (phones lift the first header item into the top bar) and spaces it like FoF Polls.
  addComposerChip({
    key: 'quiz',
    icon: 'fas fa-graduation-cap',
    label: () => app.translator.trans('ernestdefoe-brainstorm.forum.composer.add'),
    visible: () => !!app.forum.attribute('canViewQuizzes') && !!app.session.user,
    onclick: (body) => app.modal.show(() => import('./components/QuizPickerModal'), { composer: body.composer }),
  });

  extend('flarum/forum/components/SettingsPage', 'privacyItems', function (this: any, items: any) {
    if (!app.forum.attribute('canViewQuizzes')) return;

    const user = this.user;

    items.add(
      'quizPrivate',
      <Switch
        state={!!user.attribute('quizPrivate')}
        loading={this.quizPrivateLoading}
        onchange={(value: boolean) => {
          this.quizPrivateLoading = true;
          user.save({ quizPrivate: value }).finally(() => {
            this.quizPrivateLoading = false;
            m.redraw();
          });
        }}
      >
        {app.translator.trans('ernestdefoe-brainstorm.forum.settings.private')}
      </Switch>
    );
  });

  registerWidgets();
});
